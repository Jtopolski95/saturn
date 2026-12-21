import { promises as fs } from "node:fs"
import path from "node:path"
import { SCOUT_CANDIDATES, type ScoutCandidate } from "@/lib/agents/scout-catalog"
import { getRepository } from "@/lib/db"
import { extractJson, researchWithClaude, anthropicConfigured, anthropicModel } from "@/lib/llm"
import { expectedValue } from "@/lib/scoring"
import { section12Violation } from "@/lib/section12"
import type {
  JsonObject,
  Opportunity,
  OpportunityDraft,
  OpportunityType,
  Profile,
  ScoutRunResult,
} from "@/lib/types"

const LOCAL_BATCH = 4
const TYPES = new Set<OpportunityType>([
  "gig",
  "product_idea",
  "client_lead",
  "arbitrage",
  "other",
])

interface PlannedInsert {
  draft: OpportunityDraft
  score: number
}

interface Discarded {
  title: string
  reason: string
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function overlaps(haystack: string[], needles: string[]): string[] {
  const normalized = haystack.map(normalize).filter(Boolean)
  const found: string[] = []
  for (const needle of needles) {
    const token = normalize(needle)
    if (!token) continue
    const hit = normalized.some(
      (item) => item.includes(token) || token.includes(item),
    )
    if (hit) found.push(needle)
  }
  return found
}

function existingKeys(rows: Opportunity[]): Set<string> {
  const keys = new Set<string>()
  for (const row of rows) {
    keys.add(normalize(row.title))
    const slug = row.raw_data?.scout_slug
    if (typeof slug === "string") keys.add(slug)
  }
  return keys
}

function personalize(
  candidate: ScoutCandidate,
  profile: Profile,
): { description: string; confidence: number; skills: string[]; niches: string[] } {
  const skills = overlaps(profile.skills, candidate.skill_tags)
  const niches = overlaps(profile.target_niches, candidate.niche_tags)
  const confidence = Math.min(
    0.92,
    Math.max(
      0.05,
      candidate.confidence_score + skills.length * 0.035 + niches.length * 0.025,
    ),
  )
  const fit = skills.length
    ? `Fit: lines up with ${skills.join(", ")}.`
    : "Fit: no direct skill match on the current profile, so confidence stays near the base estimate."
  const niche = niches.length ? ` Niche overlap: ${niches.join(", ")}.` : ""
  return {
    description: `${candidate.description} ${fit}${niche}`,
    confidence: Number(confidence.toFixed(2)),
    skills,
    niches,
  }
}

function planLocal(
  profile: Profile,
  existing: Opportunity[],
): { planned: PlannedInsert[]; discarded: Discarded[] } {
  const keys = existingKeys(existing)
  const discarded: Discarded[] = []
  const allowed: PlannedInsert[] = []

  for (const candidate of SCOUT_CANDIDATES) {
    const personalized = personalize(candidate, profile)
    const blob = [
      candidate.title,
      personalized.description,
      candidate.action_plan,
      candidate.research_notes,
    ].join("\n")
    const violation = section12Violation(blob, candidate.capital_required)
    if (violation) {
      discarded.push({ title: candidate.title, reason: violation })
      continue
    }
    if (keys.has(candidate.slug) || keys.has(normalize(candidate.title))) continue
    const draft: OpportunityDraft = {
      user_id: profile.id,
      title: candidate.title,
      description: personalized.description,
      source_url: candidate.source_url,
      type: candidate.type,
      estimated_revenue: candidate.estimated_revenue,
      estimated_hours: candidate.estimated_hours,
      capital_required: candidate.capital_required,
      confidence_score: personalized.confidence,
      status: "new",
      raw_data: {
        scout_slug: candidate.slug,
        action_plan: candidate.action_plan,
        research_notes: candidate.research_notes,
        source_label: candidate.source_label,
        skill_matches: personalized.skills,
        niche_matches: personalized.niches,
        mode: "local",
      },
    }
    allowed.push({ draft, score: expectedValue(draft) })
  }

  const ranked = [...allowed].sort((a, b) => b.score - a.score)
  return { planned: ranked.slice(0, LOCAL_BATCH), discarded }
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return null
}

function planFromModel(
  profile: Profile,
  existing: Opportunity[],
  payload: unknown,
): { planned: PlannedInsert[]; discarded: Discarded[] } {
  const discarded: Discarded[] = []
  const record =
    payload && typeof payload === "object"
      ? (payload as { opportunities?: unknown })
      : null
  const rows = Array.isArray(record?.opportunities) ? record.opportunities : null
  if (!rows) {
    throw new Error("Scout JSON is missing an opportunities array")
  }
  const keys = existingKeys(existing)
  const allowed: PlannedInsert[] = []

  for (const row of rows) {
    if (!row || typeof row !== "object") {
      discarded.push({ title: "Untitled", reason: "Malformed item" })
      continue
    }
    const item = row as Record<string, unknown>
    const title = typeof item.title === "string" ? item.title.trim() : ""
    if (!title) {
      discarded.push({ title: "Untitled", reason: "Missing title" })
      continue
    }
    const type =
      typeof item.type === "string" && TYPES.has(item.type as OpportunityType)
        ? (item.type as OpportunityType)
        : null
    const revenue = asNumber(item.estimated_revenue)
    const hours = asNumber(item.estimated_hours)
    const capital = asNumber(item.capital_required) ?? 0
    const confidence = asNumber(item.confidence_score)
    const description = typeof item.description === "string" ? item.description.trim() : ""
    const actionPlan = typeof item.action_plan === "string" ? item.action_plan.trim() : ""
    const sourceUrl =
      typeof item.source_url === "string" && item.source_url.startsWith("http")
        ? item.source_url
        : null

    if (!type || revenue == null || hours == null || hours <= 0 || confidence == null) {
      discarded.push({
        title,
        reason: "Missing type, revenue, hours, or confidence",
      })
      continue
    }
    if (confidence < 0 || confidence > 1) {
      discarded.push({ title, reason: "Confidence must be between 0 and 1" })
      continue
    }
    const violation = section12Violation(
      `${title}\n${description}\n${actionPlan}`,
      capital,
    )
    if (violation) {
      discarded.push({ title, reason: violation })
      continue
    }
    const slug = `llm:${normalize(title)}`
    if (keys.has(slug) || keys.has(normalize(title))) {
      discarded.push({ title, reason: "Already in the feed" })
      continue
    }
    keys.add(slug)
    keys.add(normalize(title))
    const draft: OpportunityDraft = {
      user_id: profile.id,
      title,
      description,
      source_url: sourceUrl,
      type,
      estimated_revenue: revenue,
      estimated_hours: hours,
      capital_required: Math.max(0, capital),
      confidence_score: Number(confidence.toFixed(2)),
      status: "new",
      raw_data: {
        scout_slug: slug,
        action_plan: actionPlan,
        source_label: "Anthropic Scout run",
        mode: "anthropic",
      },
    }
    allowed.push({ draft, score: expectedValue(draft) })
  }

  return {
    planned: [...allowed].sort((a, b) => b.score - a.score).slice(0, 8),
    discarded,
  }
}

function resultMessage(inserted: number, discarded: number, exhausted: boolean): string {
  const held =
    discarded > 0
      ? ` Held back ${discarded} that break the research rules.`
      : ""
  if (inserted === 0 && exhausted) {
    return `No new opportunities. The local research set is already in the feed.${held}`
  }
  if (inserted === 0) {
    return `No new opportunities.${held}`
  }
  const noun = inserted === 1 ? "opportunity" : "opportunities"
  return `Added ${inserted} ${noun}.${held}`
}

async function readScoutPrompt(): Promise<string> {
  const file = path.join(process.cwd(), "prompts", "scout.txt")
  return fs.readFile(file, "utf8")
}

export async function runScout(): Promise<ScoutRunResult> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const existing = await repo.listOpportunities(profile.id)
  const prompt = await readScoutPrompt()
  const mode = anthropicConfigured() ? "anthropic" : "local"
  const model = mode === "anthropic" ? `${anthropicModel()} + web search` : null

  let planned: PlannedInsert[] = []
  let discarded: Discarded[] = []
  let status = "completed"
  let failure: string | null = null

  try {
    if (mode === "anthropic") {
      const user = [
        `Current user skills: ${profile.skills.join(", ") || "(none listed)"}`,
        `Current target niches: ${profile.target_niches.join(", ") || "(none listed)"}`,
        "",
        "Use web search to find 6 to 8 concrete, current opportunities personalized to this user.",
        "Put the page you found each one on in source_url.",
        "The server will re-rank by (estimated_revenue / estimated_hours) × confidence_score.",
        "Return strict JSON only, with this shape:",
        JSON.stringify(
          {
            opportunities: [
              {
                title: "string",
                description: "string",
                source_url: null,
                type: "gig | product_idea | client_lead | arbitrage | other",
                estimated_revenue: 0,
                estimated_hours: 1,
                capital_required: 0,
                confidence_score: 0.5,
                action_plan: "one sentence",
              },
            ],
          },
          null,
          2,
        ),
        "confidence_score is between 0 and 1. estimated_hours must be greater than 0.",
        "Do not include survey sites, reward apps, offer walls, microtask platforms, MLMs, scams, unclear offers, significant upfront payments, or banned automation.",
      ].join("\n")
      const completion = await researchWithClaude(prompt, user, 6000, 8)
      const parsed = extractJson(completion.text)
      const plan = planFromModel(profile, existing, parsed)
      planned = plan.planned
      discarded = plan.discarded
    } else {
      const plan = planLocal(profile, existing)
      planned = plan.planned
      discarded = plan.discarded
    }
  } catch (error) {
    status = "failed"
    failure = error instanceof Error ? error.message : "Scout failed"
  }

  const insertedRows =
    status === "completed" && planned.length
      ? await repo.insertOpportunities(planned.map((item) => item.draft))
      : []

  const inserted = insertedRows.map((row) => ({
    id: row.id,
    title: row.title,
    score: Number(expectedValue(row).toFixed(2)),
  }))

  const localExhausted =
    mode === "local" &&
    planned.length === 0 &&
    SCOUT_CANDIDATES.filter(
      (candidate) => !section12Violation(candidate.title + candidate.description, candidate.capital_required),
    ).every((candidate) => existingKeys(existing).has(candidate.slug))

  const message =
    status === "failed"
      ? failure || "Scout failed"
      : resultMessage(inserted.length, discarded.length, localExhausted)

  const output: JsonObject = {
    summary: message,
    mode,
    model,
    inserted: inserted.map((item) => item.title),
    scores: inserted.map((item) => item.score),
    discarded: discarded.map((item) => `${item.title}: ${item.reason}`),
    prompt_file: "prompts/scout.txt",
  }
  if (failure) output.error = failure

  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "scout",
    input: {
      skills: profile.skills,
      niches: profile.target_niches,
      prompt_file: "prompts/scout.txt",
      mode,
      model,
    },
    output,
    status,
  })

  if (status === "failed") {
    throw new Error(message)
  }

  return {
    ok: true,
    mode,
    model,
    inserted,
    discarded,
    message,
  }
}
