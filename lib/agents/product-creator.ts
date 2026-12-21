import { promises as fs } from "node:fs"
import path from "node:path"
import { buildLocalProduct, type LocalProductDraft } from "@/lib/agents/local-product"
import { getRepository } from "@/lib/db"
import {
  anthropicConfigured,
  completeDraft,
  draftingBrain,
  extractJson,
  researchWithClaude,
  type Brain,
} from "@/lib/llm"
import { section12Violation } from "@/lib/section12"
import { textField } from "@/lib/format"
import type {
  ChecklistItem,
  JsonObject,
  Opportunity,
  Product,
  ProductFile,
  Profile,
} from "@/lib/types"

export class ProductCreatorError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const PLATFORMS = new Set(["gumroad", "etsy", "own_site", "lemon_squeezy", "notion"])
const FILLER = /\b(lorem ipsum|placeholder text|todo\b|tbd\b|\[insert|your text here)\b/i

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function normalizePlatform(value: string): string {
  const token = value.toLowerCase().replace(/[\s-]+/g, "_")
  if (PLATFORMS.has(token)) return token
  if (token.includes("gumroad")) return "gumroad"
  if (token.includes("etsy")) return "etsy"
  if (token.includes("notion")) return "notion"
  if (token.includes("lemon")) return "lemon_squeezy"
  if (token.includes("site") || token.includes("own")) return "own_site"
  return ""
}

export function validateProductDraft(
  draft: LocalProductDraft,
  context: { text: string; capitalRequired: number },
): string | null {
  if (draft.title.length < 4 || draft.title.length > 140) {
    return "Title must be a specific name, not a fragment."
  }
  if (draft.description.length < 80) {
    return "Description is too thin to sell."
  }
  const hasBullets = /(^|\n)\s*[-*]\s+\S/.test(draft.sales_copy)
  if (draft.sales_copy.length < 120 || !hasBullets) {
    return "Sales copy needs a real pitch and bullet benefits."
  }
  if (!Number.isFinite(draft.price) || draft.price < 5 || draft.price > 500) {
    return "Price must be a digital-product price between $5 and $500."
  }
  if (!draft.platform) return "Platform is missing."
  if (draft.files.length < 1 || draft.files.length > 6) {
    return "Include between one and six files."
  }
  for (const file of draft.files) {
    if (!file.name || !file.kind || file.content.trim().length < 200) {
      return `File ${file.name || "(unnamed)"} needs the actual product, not a stub.`
    }
  }
  if (draft.launch_checklist.length < 3 || draft.launch_checklist.length > 8) {
    return "Launch checklist needs a handful of concrete steps."
  }
  const blob = [
    draft.title,
    draft.description,
    draft.sales_copy,
    ...draft.files.map((file) => `${file.name}\n${file.content}`),
    ...draft.launch_checklist.map((item) => item.label),
    context.text,
  ].join("\n")
  if (FILLER.test(blob)) {
    return "Draft still contains placeholder copy."
  }
  return section12Violation(blob, context.capitalRequired)
}

function parseModelDraft(payload: unknown): LocalProductDraft {
  const record = asRecord(payload)
  if (!record) throw new ProductCreatorError("Product Creator JSON was not an object.", 502)
  const filesRaw = Array.isArray(record.files) ? record.files : []
  const files: ProductFile[] = filesRaw.map((entry) => {
    const file = asRecord(entry)
    return {
      name: asString(file?.name),
      kind: asString(file?.kind) || "markdown",
      content: asString(file?.content),
    }
  })
  const checksRaw = Array.isArray(record.launch_checklist) ? record.launch_checklist : []
  const launch_checklist: ChecklistItem[] = checksRaw
    .map((entry, index) => {
      const label =
        typeof entry === "string"
          ? entry.trim()
          : asString(asRecord(entry)?.label)
      return {
        id: `check-${index + 1}`,
        label,
        done: false,
      }
    })
    .filter((item) => item.label.length >= 8)
  const priceValue = record.price
  const price =
    typeof priceValue === "number"
      ? priceValue
      : typeof priceValue === "string" && priceValue.trim()
        ? Number(priceValue)
        : NaN
  return {
    title: asString(record.title),
    description: asString(record.description),
    sales_copy: asString(record.sales_copy),
    price: Number.isFinite(price) ? Math.round(price) : NaN,
    files,
    platform: normalizePlatform(
      asString(record.platform_recommendation) || asString(record.platform),
    ),
    launch_checklist,
  }
}

function opportunityBlob(opportunity: Opportunity): string {
  return [
    opportunity.title,
    opportunity.description,
    textField(opportunity.raw_data, "action_plan"),
    textField(opportunity.raw_data, "research_notes"),
  ]
    .filter(Boolean)
    .join("\n")
}

async function readPrompt(): Promise<string> {
  return fs.readFile(path.join(process.cwd(), "prompts", "product_creator.txt"), "utf8")
}

/** Claude with web search: what already sells in this space, at what price, and where the gap is. */
async function marketScan(opportunity: Opportunity, profile: Profile): Promise<{ notes: string; model: string }> {
  const system = [
    "You research digital-product markets for a solo creator.",
    "Use web search. Report only what you found on real pages, with each page's URL.",
    "Never invent sales numbers. Plain text, under 300 words.",
  ].join(" ")
  const user = [
    `Product idea: ${opportunity.title}`,
    `Details: ${opportunity.description ?? ""}`,
    `Creator's skills: ${profile.skills.join(", ") || "(none listed)"}`,
    "",
    "1. List 3 to 6 comparable products sold now: name, platform, price, and what buyers praise or complain about (URL each).",
    "2. Name the gap a new product could fill.",
    "3. Give a sensible price range, and say what it rests on.",
  ].join("\n")
  const research = await researchWithClaude(system, user, 4000, 5)
  return { notes: research.text, model: research.model }
}

async function draftFromModel(
  prompt: string,
  opportunity: Opportunity,
  profile: Profile,
  brain: Brain,
  research: string | null,
): Promise<{ draft: LocalProductDraft; model: string }> {
  const user = [
    `Author name: ${profile.full_name ?? "the user"}`,
    `Skills: ${profile.skills.join(", ") || "(none listed)"}`,
    `Niches: ${profile.target_niches.join(", ") || "(none listed)"}`,
    "",
    "Turn this product idea into one draft the author would sell under their name.",
    `Title: ${opportunity.title}`,
    `Description: ${opportunity.description ?? ""}`,
    `Estimated revenue for the offer: ${opportunity.estimated_revenue ?? "unknown"}`,
    `Estimated hours: ${opportunity.estimated_hours ?? "unknown"}`,
    `Capital required: ${opportunity.capital_required}`,
    `Next action already noted: ${textField(opportunity.raw_data, "action_plan") ?? "(none)"}`,
    "",
    research
      ? `Market research from the live web (use it for positioning and price; don't copy anyone's product):\n${research}`
      : "No live market research this run. Use what you know, and don't invent sales figures or competitors.",
    "",
    "Return strict JSON only:",
    JSON.stringify(
      {
        title: "specific product name",
        description: "what the buyer gets",
        sales_copy: "pitch, then bullet benefits starting with '- '",
        price: 39,
        files: [
          { name: "guide.md", kind: "markdown", content: "the actual product, not a stub" },
        ],
        platform_recommendation: "gumroad | etsy | own_site | lemon_squeezy | notion",
        launch_checklist: ["concrete step the author completes before publishing"],
      },
      null,
      2,
    ),
    "price is a single digital price between 5 and 500.",
    "files must contain the real product content. No placeholder copy.",
    "Do not include survey sites, reward apps, microtask platforms, MLMs, scams, significant upfront payments, or banned automation.",
    "Do not set a published status. This is a draft.",
  ].join("\n")
  const completion = await completeDraft(brain, prompt, user, brain === "hephaestus" ? 4000 : 8000)
  return { draft: parseModelDraft(extractJson(completion.text)), model: completion.model }
}

export interface ProductCreatorResult {
  ok: true
  mode: Brain
  model: string | null
  research_model: string | null
  product: Product
  message: string
}

export async function runProductCreator(opportunityId: string): Promise<ProductCreatorResult> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const opportunities = await repo.listOpportunities(profile.id)
  const opportunity = opportunities.find((row) => row.id === opportunityId)
  if (!opportunity) {
    throw new ProductCreatorError("Opportunity not found.", 404)
  }
  if (opportunity.type !== "product_idea") {
    throw new ProductCreatorError("Product Creator only drafts opportunities of type product_idea.", 400)
  }

  const prompt = await readPrompt()
  const mode: Brain = await draftingBrain()
  const context = {
    text: opportunityBlob(opportunity),
    capitalRequired: opportunity.capital_required ?? 0,
  }
  const blocked = section12Violation(context.text, context.capitalRequired)
  if (blocked) {
    await repo.insertAgentRun({
      user_id: profile.id,
      agent_name: "product_creator",
      input: {
        opportunity_id: opportunity.id,
        title: opportunity.title,
        prompt_file: "prompts/product_creator.txt",
        mode,
      },
      output: { summary: blocked, prompt_file: "prompts/product_creator.txt" },
      status: "failed",
    })
    throw new ProductCreatorError(blocked, 422)
  }

  let draft: LocalProductDraft | null = null
  let model: string | null = null
  let failure: string | null = null
  let research: string | null = null
  let researchModel: string | null = null
  let researchNote: string | null = null
  let fallbackNote: string | null = null

  // Research needs the web, so it goes to Claude when a key is set. Drafting stays with Hephaestus.
  if (mode !== "local" && anthropicConfigured()) {
    try {
      const scan = await marketScan(opportunity, profile)
      research = scan.notes
      researchModel = scan.model
    } catch (error) {
      researchNote = `Market research skipped: ${error instanceof Error ? error.message : "Claude failed"}.`
    }
  }

  try {
    if (mode !== "local") {
      try {
        const generated = await draftFromModel(prompt, opportunity, profile, mode, research)
        const invalid = validateProductDraft(generated.draft, context)
        if (invalid) throw new ProductCreatorError(invalid, 502)
        draft = generated.draft
        model = generated.model
      } catch (error) {
        // A small local model sometimes misses the shape. Keep the run useful: fall back to the
        // built-in writer, and say so in the result.
        const reason = error instanceof Error ? error.message : "model draft failed"
        fallbackNote = `The ${mode === "hephaestus" ? "Hephaestus" : "Claude"} draft didn't pass the checks (${reason}); this is the built-in draft instead.`
        draft = buildLocalProduct(opportunity, profile)
        model = null
      }
    } else {
      draft = buildLocalProduct(opportunity, profile)
    }
    const invalid = draft ? validateProductDraft(draft, context) : "Empty draft."
    if (invalid) {
      throw new ProductCreatorError(invalid, 500)
    }
  } catch (error) {
    failure = error instanceof ProductCreatorError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Product Creator failed"
  }

  if (!draft || failure) {
    await repo.insertAgentRun({
      user_id: profile.id,
      agent_name: "product_creator",
      input: {
        opportunity_id: opportunity.id,
        title: opportunity.title,
        prompt_file: "prompts/product_creator.txt",
        mode,
        model,
      },
      output: {
        summary: failure || "Product Creator failed",
        error: failure,
        prompt_file: "prompts/product_creator.txt",
      },
      status: "failed",
    })
    throw new ProductCreatorError(failure || "Product Creator failed", mode === "local" ? 500 : 502)
  }

  const product = await repo.insertProduct({
    user_id: profile.id,
    opportunity_id: opportunity.id,
    title: draft.title,
    description: draft.description,
    sales_copy: draft.sales_copy,
    price: draft.price,
    files: draft.files,
    platform: draft.platform,
    launch_checklist: draft.launch_checklist,
  })

  const message = [
    `Draft saved: ${product.title}. It is not published.`,
    model ? `Written by ${model}.` : "Written by the built-in writer.",
    researchModel ? "Researched on the live web by Claude." : "",
    researchNote ?? "",
    fallbackNote ?? "",
  ]
    .filter(Boolean)
    .join(" ")
  const output: JsonObject = {
    summary: message,
    mode,
    model,
    research_model: researchModel,
    research_notes: research,
    product_id: product.id,
    title: product.title,
    price: product.price,
    platform: product.platform,
    status: product.status,
    prompt_file: "prompts/product_creator.txt",
  }
  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "product_creator",
    input: {
      opportunity_id: opportunity.id,
      title: opportunity.title,
      skills: profile.skills,
      niches: profile.target_niches,
      prompt_file: "prompts/product_creator.txt",
      mode,
      model,
    },
    output,
    status: "completed",
  })

  return { ok: true, mode, model, research_model: researchModel, product, message }
}
