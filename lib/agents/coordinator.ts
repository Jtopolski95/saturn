import { promises as fs } from "node:fs"
import path from "node:path"
import { draftOutreachForOpportunity } from "@/lib/agents/outreach"
import { runProductCreator } from "@/lib/agents/product-creator"
import { readStandingRules, ruleBlocksText, type StandingRuleEffect } from "@/lib/agents/standing-rules"
import { getRepository } from "@/lib/db"
import { completeDraft, draftingBrain, type Brain } from "@/lib/llm"
import { weeklySummaryText } from "@/lib/roi"
import { expectedValue, rankByExpectedValue } from "@/lib/scoring"
import { section12Violation } from "@/lib/section12"
import type { JsonObject, Opportunity } from "@/lib/types"

export const HIGH_CONFIDENCE = 0.75

export class CoordinatorError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export interface QueueItem {
  id: string
  title: string
  type: string | null
  score: number
  confidence: number
  next: string
}

export interface CoordinatorAction {
  kind: "product_draft" | "outreach_draft" | "skipped"
  opportunity_id: string
  title: string
  detail: string
}

export interface CoordinatorRunResult {
  ok: true
  mode: Brain
  model: string | null
  auto_mode: boolean
  queue: QueueItem[]
  weekly: string
  actions: CoordinatorAction[]
  rules_applied: StandingRuleEffect["applied"]
  rules_ignored: StandingRuleEffect["ignored"]
  message: string
}

function active(opportunity: Opportunity): boolean {
  return opportunity.status === "new" || opportunity.status === "saved" || opportunity.status === "in_progress"
}

function nextAgent(opportunity: Opportunity, hasProduct: boolean): string {
  if (opportunity.type === "product_idea") {
    return hasProduct
      ? "Product Creator already drafted this. Leave it unpublished."
      : "Product Creator can draft it. Publishing stays with you."
  }
  if (opportunity.type === "client_lead") {
    return "Outreach can draft one note. Sending stays with you."
  }
  return "No automatic draft. This is not a product idea or a client lead."
}

async function readPrompt(): Promise<string> {
  return fs.readFile(path.join(process.cwd(), "prompts", "coordinator.txt"), "utf8")
}

async function modelNote(prompt: string, localSummary: string): Promise<{ text: string; model: string; brain: Brain } | null> {
  const brain = await draftingBrain()
  if (brain === "local") return null
  const completion = await completeDraft(
    brain,
    prompt,
    [
      "Write a short weekly note from this local summary.",
      "Do not say you published, sent, or delivered anything.",
      "Do not invent numbers.",
      localSummary,
    ].join("\n"),
    800,
  )
  const text = completion.text.trim()
  if (/\b(i published|i sent|i delivered|message sent|now live)\b/i.test(text)) return null
  if (section12Violation(text.length < 20 ? `${text} weekly note.` : text, 0)) return null
  return { text, model: completion.model, brain }
}

export async function runCoordinator(): Promise<CoordinatorRunResult> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const preferences = await repo.getPreferences()
  const [opportunities, products, clients, work, transactions, runs] = await Promise.all([
    repo.listOpportunities(profile.id),
    repo.listProducts(profile.id),
    repo.listClients(profile.id),
    repo.listWorkItems(profile.id),
    repo.listTransactions(profile.id),
    repo.listAgentRuns(profile.id),
  ])
  const rules = readStandingRules(preferences)
  const ranked = rankByExpectedValue(opportunities.filter(active))
  const productIds = new Set(products.map((product) => product.opportunity_id).filter(Boolean))
  const queue: QueueItem[] = ranked.slice(0, 5).map((opportunity) => ({
    id: opportunity.id,
    title: opportunity.title,
    type: opportunity.type,
    score: Number(expectedValue(opportunity).toFixed(2)),
    confidence: opportunity.confidence_score ?? 0,
    next: nextAgent(opportunity, productIds.has(opportunity.id)),
  }))
  const top = ranked[0]
  const weekly = weeklySummaryText({
    now: new Date(),
    transactions,
    runs,
    clients,
    opportunities,
    work,
    topTitle: top?.title ?? null,
    topScore: top ? expectedValue(top) : null,
  })

  const actions: CoordinatorAction[] = []
  if (!preferences.auto_mode) {
    actions.push({
      kind: "skipped",
      opportunity_id: top?.id ?? "",
      title: top?.title ?? "Queue",
      detail: "Auto-mode is off. The queue is prioritized and nothing was drafted.",
    })
  } else {
    const candidate = ranked.find(
      (opportunity) =>
        (opportunity.confidence_score ?? 0) >= HIGH_CONFIDENCE &&
        (opportunity.type === "product_idea" || opportunity.type === "client_lead"),
    )
    if (!candidate) {
      actions.push({
        kind: "skipped",
        opportunity_id: top?.id ?? "",
        title: top?.title ?? "Queue",
        detail: `No product idea or client lead at confidence ${HIGH_CONFIDENCE} or higher.`,
      })
    } else {
      const blob = `${candidate.title}\n${candidate.description ?? ""}`
      const blocked = section12Violation(blob, candidate.capital_required ?? 0)
      const avoided = ruleBlocksText(rules, blob)
      if (blocked || avoided) {
        actions.push({
          kind: "skipped",
          opportunity_id: candidate.id,
          title: candidate.title,
          detail: blocked || avoided || "Skipped.",
        })
      } else if (candidate.type === "product_idea") {
        if (rules.blockProductCreator) {
          actions.push({
            kind: "skipped",
            opportunity_id: candidate.id,
            title: candidate.title,
            detail: "Standing rule blocks Product Creator drafts.",
          })
        } else if (productIds.has(candidate.id)) {
          actions.push({
            kind: "skipped",
            opportunity_id: candidate.id,
            title: candidate.title,
            detail: "A product draft already exists. It was left unpublished.",
          })
        } else {
          try {
            const created = await runProductCreator(candidate.id)
            actions.push({
              kind: "product_draft",
              opportunity_id: candidate.id,
              title: candidate.title,
              detail: `${created.message} Status ${created.product.status}.`,
            })
          } catch (error) {
            actions.push({
              kind: "skipped",
              opportunity_id: candidate.id,
              title: candidate.title,
              detail: error instanceof Error ? error.message : "Product Creator did not draft.",
            })
          }
        }
      } else if (rules.blockOutreach) {
        actions.push({
          kind: "skipped",
          opportunity_id: candidate.id,
          title: candidate.title,
          detail: "Standing rule blocks outreach drafts.",
        })
      } else {
        try {
          const drafted = await draftOutreachForOpportunity(candidate.id)
          actions.push({
            kind: drafted.skipped ? "skipped" : "outreach_draft",
            opportunity_id: candidate.id,
            title: candidate.title,
            detail: drafted.skipped
              ? drafted.reason ?? "Already drafted."
              : `Draft saved for ${drafted.company}. It is not sent.`,
          })
        } catch (error) {
          actions.push({
            kind: "skipped",
            opportunity_id: candidate.id,
            title: candidate.title,
            detail: error instanceof Error ? error.message : "Outreach did not draft.",
          })
        }
      }
    }
  }

  let model: string | null = null
  let brain: Brain = "local"
  let narrative = weekly
  const prompt = await readPrompt()
  try {
    const note = await modelNote(prompt, weekly)
    if (note) {
      model = note.model
      brain = note.brain
      narrative = `${weekly} Model note: ${note.text}`
    }
  } catch {
    model = null
  }

  const drafted = actions.filter((action) => action.kind !== "skipped")
  const message = preferences.auto_mode
    ? drafted.length
      ? `Coordinator drafted ${drafted.length}. Nothing was published, sent, or delivered.`
      : "Coordinator prioritized the queue. Auto-mode drafted nothing."
    : "Coordinator prioritized the queue. Auto-mode is off, so nothing was drafted."

  const output: JsonObject = {
    summary: message,
    weekly: narrative,
    auto_mode: preferences.auto_mode,
    queue: queue.map((item) => `${item.title} (${item.score}/hr)`),
    actions: actions.map((action) => `${action.kind}: ${action.detail}`),
    rules_ignored: rules.ignored.map((rule) => rule.reason),
    prompt_file: "prompts/coordinator.txt",
  }
  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "coordinator",
    input: {
      prompt_file: "prompts/coordinator.txt",
      auto_mode: preferences.auto_mode,
      mode: brain,
      model,
    },
    output,
    status: "completed",
  })

  return {
    ok: true,
    mode: brain,
    model,
    auto_mode: preferences.auto_mode,
    queue,
    weekly: narrative,
    actions,
    rules_applied: rules.applied,
    rules_ignored: rules.ignored,
    message,
  }
}
