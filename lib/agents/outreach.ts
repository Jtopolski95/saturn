import { promises as fs } from "node:fs"
import path from "node:path"
import { OUTREACH_CANDIDATES, type OutreachCandidate } from "@/lib/agents/outreach-catalog"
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
  Client,
  JsonObject,
  Opportunity,
  OutreachChannel,
  Profile,
} from "@/lib/types"

export const OUTREACH_DEFAULT_LIMIT = 5
export const OUTREACH_MAX_LIMIT = 15

const CHANNELS = new Set<OutreachChannel>(["email", "linkedin", "twitter"])
const FILLER =
  /\b(lorem ipsum|placeholder text|todo\b|tbd\b|\[insert|your text here|dear sir|dear madam)\b/i
const GENERIC =
  /i hope this (email|message|note) finds you|companies like yours|just circling back|touch base|\[(name|company)\]/i

export class OutreachError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export interface OutreachDraft {
  slug: string | null
  name: string
  company: string
  email: string | null
  linkedin_url: string | null
  notes: string
  channel: OutreachChannel
  subject: string
  body: string
}

export type OutreachMode = "local" | "anthropic" | "claude+hephaestus"

export interface OutreachRunResult {
  ok: true
  mode: OutreachMode
  model: string | null
  limit: number
  capped: boolean
  inserted: {
    client_id: string
    message_id: string
    name: string
    company: string
    channel: OutreachChannel
  }[]
  discarded: { company: string; reason: string }[]
  skipped: number
  message: string
}

export function parseOutreachLimit(value: unknown): { limit: number; capped: boolean } {
  if (value === undefined || value === null || value === "") {
    return { limit: OUTREACH_DEFAULT_LIMIT, capped: false }
  }
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new OutreachError("limit must be a whole number.")
  }
  if (value < 1) throw new OutreachError("limit must be at least 1.")
  if (value > OUTREACH_MAX_LIMIT) return { limit: OUTREACH_MAX_LIMIT, capped: true }
  return { limit: value, capped: false }
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function authorName(profile: Profile): string {
  return profile.full_name?.trim() || "The author"
}

function matchingSkill(profile: Profile, candidate: OutreachCandidate): string | null {
  const skills = profile.skills.map(normalize).filter(Boolean)
  for (const tag of candidate.skill_tags) {
    const token = normalize(tag)
    if (skills.some((skill) => skill.includes(token) || token.includes(skill))) return tag
  }
  return null
}

function companyKey(company: string): string {
  return normalize(company)
}

function slugFromNotes(notes: string | null): string | null {
  const match = notes?.match(/^Ref: ([a-z0-9:-]+)$/m)
  return match?.[1] ?? null
}

function knownKeys(clients: Client[]): Set<string> {
  const keys = new Set<string>()
  for (const client of clients) {
    if (client.company) keys.add(companyKey(client.company))
    const slug = slugFromNotes(client.notes)
    if (slug) keys.add(`slug:${slug}`)
  }
  return keys
}

function notesFor(
  candidate: Pick<OutreachCandidate, "slug" | "source_label" | "research" | "follow_up">,
  skill: string | null,
): string {
  const fit = skill ? `Fit: ${skill}.` : "Fit: no direct skill overlap on the current profile."
  return [
    `Public source: ${candidate.source_label}`,
    `Research: ${candidate.research}`,
    `Follow-up, which you send yourself: ${candidate.follow_up}`,
    fit,
    `Ref: ${candidate.slug}`,
  ].join("\n")
}

export function validateOutreachDraft(draft: OutreachDraft): string | null {
  if (draft.name.length < 3 || draft.name.length > 80) return "Prospect name is missing."
  if (draft.company.length < 2 || draft.company.length > 80) return "Company is missing."
  if (/^(prospect|company|contact|test)$/i.test(draft.name)) return "Prospect name is a placeholder."
  if (draft.subject.length < 8 || draft.subject.length > 140) return "Subject is too thin."
  if (draft.body.length < 160 || draft.body.length > 1200) {
    return "The message needs a short, specific draft."
  }
  const companyHit = draft.body.toLowerCase().includes(draft.company.toLowerCase())
  const nameHit = draft.body.toLowerCase().includes(draft.name.split(" ")[0]?.toLowerCase() ?? "")
  if (!companyHit && !nameHit) {
    return "The draft does not mention this prospect."
  }
  if (!CHANNELS.has(draft.channel)) return "Channel must be email, linkedin, or twitter."
  if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) return "Email is not usable."
  if (draft.linkedin_url) {
    if (!/^https:\/\//.test(draft.linkedin_url)) return "Profile link must be a public https URL."
    if (/messaging|compose|inmail/i.test(draft.linkedin_url)) {
      return "Profile link looks like a compose screen."
    }
  }
  if (draft.notes.length < 40) return "Research notes are missing."
  if (!/follow-up/i.test(draft.notes)) return "The notes need a follow-up you would send yourself."
  const blob = [draft.name, draft.company, draft.subject, draft.body, draft.notes].join("\n")
  if (FILLER.test(blob) || GENERIC.test(blob)) return "Draft still reads like a template."
  if ((draft.body.match(/[.!?]/g) ?? []).length < 2) {
    return "The draft needs more than a greeting."
  }
  return section12Violation(blob, 0)
}

function fromCandidate(candidate: OutreachCandidate, profile: Profile): OutreachDraft {
  const skill = matchingSkill(profile, candidate)
  const author = authorName(profile)
  return {
    slug: candidate.slug,
    name: candidate.name,
    company: candidate.company,
    email: candidate.email,
    linkedin_url: candidate.linkedin_url,
    notes: notesFor(candidate, skill),
    channel: candidate.channel,
    subject: candidate.subject,
    body: candidate.body({ author, skill }),
  }
}

function planLocal(
  profile: Profile,
  clients: Client[],
  limit: number,
): { drafts: OutreachDraft[]; discarded: { company: string; reason: string }[]; skipped: number } {
  const known = knownKeys(clients)
  const discarded: { company: string; reason: string }[] = []
  const ready: { draft: OutreachDraft; priority: number; slug: string }[] = []
  let skipped = 0

  for (const candidate of OUTREACH_CANDIDATES) {
    const draft = fromCandidate(candidate, profile)
    const blob = [draft.subject, draft.body, draft.notes, candidate.research].join("\n")
    const violation = section12Violation(blob, 0)
    if (violation) {
      discarded.push({ company: candidate.company, reason: violation })
      continue
    }
    if (known.has(companyKey(candidate.company)) || known.has(`slug:${candidate.slug}`)) {
      skipped += 1
      continue
    }
    const invalid = validateOutreachDraft(draft)
    if (invalid) {
      discarded.push({ company: candidate.company, reason: invalid })
      continue
    }
    if (!draft.body.includes(candidate.anchor)) {
      discarded.push({ company: candidate.company, reason: "Draft missed the public fact it was written for." })
      continue
    }
    ready.push({ draft, priority: candidate.priority, slug: candidate.slug })
  }

  ready.sort((a, b) => b.priority - a.priority || a.slug.localeCompare(b.slug))
  return { drafts: ready.slice(0, limit).map((row) => row.draft), discarded, skipped }
}

function parseModelProspects(payload: unknown): OutreachDraft[] {
  const record = asRecord(payload)
  const rows = Array.isArray(record?.prospects)
    ? record.prospects
    : Array.isArray(payload)
      ? payload
      : null
  if (!rows) throw new OutreachError("Outreach JSON needs a prospects array.", 502)
  return rows.map((entry) => {
    const item = asRecord(entry)
    const channelToken = asString(item?.channel).toLowerCase().replace(/[\s-]+/g, "_")
    const channel = CHANNELS.has(channelToken as OutreachChannel)
      ? (channelToken as OutreachChannel)
      : "email"
    const source = asString(item?.source) || asString(item?.source_label)
    const research = asString(item?.research)
    const follow = asString(item?.follow_up) || asString(item?.followUp)
    const providedNotes = asString(item?.notes)
    const notes = providedNotes.includes("Follow-up")
      ? providedNotes
      : [
          source ? `Public source: ${source}` : "",
          research ? `Research: ${research}` : "",
          follow ? `Follow-up, which you send yourself: ${follow}` : "",
          providedNotes,
        ]
          .filter(Boolean)
          .join("\n")
    const email = asString(item?.email)
    const link = asString(item?.linkedin_url) || asString(item?.linkedin)
    return {
      slug: null,
      name: asString(item?.name),
      company: asString(item?.company),
      email: email || null,
      linkedin_url: link || null,
      notes,
      channel,
      subject: asString(item?.subject),
      body: asString(item?.body),
    }
  })
}

async function readPrompt(): Promise<string> {
  return fs.readFile(path.join(process.cwd(), "prompts", "outreach.txt"), "utf8")
}

/** Claude with web search finds real prospects. With `withMessages`, it also writes the drafts. */
async function researchProspects(
  prompt: string,
  profile: Profile,
  clients: Client[],
  limit: number,
  withMessages: boolean,
): Promise<{ drafts: OutreachDraft[]; model: string }> {
  const existing = clients
    .map((client) => `${client.name ?? ""} at ${client.company ?? "unknown"}`)
    .join("\n")
  const shape: Record<string, unknown> = {
    name: "First Last",
    company: "Specific company",
    email: null,
    linkedin_url: null,
    source: "the public page's URL and the date you read it",
    research: "one concrete fact from that page",
    channel: "email | linkedin | twitter",
  }
  if (withMessages) {
    shape.subject = "a subject that only fits this prospect"
    shape.body = "a short message that cites the fact. The author sends it. You do not."
    shape.follow_up = "the next draft if they do not answer, which the author also sends"
  }
  const user = [
    `Author name: ${authorName(profile)}`,
    `Skills: ${profile.skills.join(", ") || "(none listed)"}`,
    `Niches: ${profile.target_niches.join(", ") || "(none listed)"}`,
    "",
    `Find ${limit} new prospects with web search. Real people and companies on public pages only.`,
    withMessages ? "Write one short draft each." : "Do not write messages. Another writer drafts them from your research.",
    "Do not repeat anyone already in the pipeline:",
    existing || "(none)",
    "",
    "Return strict JSON only:",
    JSON.stringify({ prospects: [shape] }, null, 2),
    "Never include a sent status. These are drafts.",
    "No survey sites, reward apps, microtask platforms, MLMs, upfront-payment offers, or banned automation.",
    "No generic template language.",
  ].join("\n")
  const research = await researchWithClaude(prompt, user, 8000, Math.min(10, limit + 3))
  return { drafts: parseModelProspects(extractJson(research.text)), model: research.model }
}

/** Hephaestus (or Claude, as a fallback) writes each message from the researched facts. */
async function writeMessages(
  brain: Brain,
  prompt: string,
  profile: Profile,
  drafts: OutreachDraft[],
): Promise<{ drafts: OutreachDraft[]; model: string }> {
  const list = drafts.map((draft, index) => ({
    index,
    name: draft.name,
    company: draft.company,
    channel: draft.channel,
    research_notes: draft.notes,
  }))
  const user = [
    `Author name: ${authorName(profile)}`,
    `Skills: ${profile.skills.join(", ") || "(none listed)"}`,
    "",
    "The research is done. Write one short, value-first draft per prospect below.",
    "Each message must cite that prospect's researched fact. Invent nothing beyond the notes.",
    JSON.stringify(list, null, 2),
    "",
    "Return strict JSON only:",
    JSON.stringify(
      {
        drafts: [
          {
            index: 0,
            subject: "a subject that only fits this prospect",
            body: "a short message that cites the fact. The author sends it. You do not.",
            follow_up: "the next draft if they do not answer, which the author also sends",
          },
        ],
      },
      null,
      2,
    ),
    "Never say a message was sent. No generic template language.",
  ].join("\n")
  const completion = await completeDraft(brain, prompt, user, 3000)
  const record = asRecord(extractJson(completion.text))
  const rows = Array.isArray(record?.drafts) ? record.drafts : []
  const byIndex = new Map<number, Record<string, unknown>>()
  for (const row of rows) {
    const item = asRecord(row)
    if (item && typeof item.index === "number") byIndex.set(item.index, item)
  }
  const written = drafts.map((draft, index) => {
    const item = byIndex.get(index)
    const follow = asString(item?.follow_up)
    return {
      ...draft,
      subject: asString(item?.subject),
      body: asString(item?.body),
      notes: follow ? `${draft.notes}\nFollow-up, which you send yourself: ${follow}` : draft.notes,
    }
  })
  return { drafts: written, model: completion.model }
}

function summarize(
  inserted: number,
  discarded: number,
  skipped: number,
  capped: boolean,
): string {
  const parts = [`Added ${inserted} draft${inserted === 1 ? "" : "s"}.`]
  if (discarded) {
    parts.push(`Held back ${discarded} that break the research rules.`)
  }
  if (skipped) parts.push(`Skipped ${skipped} already in the pipeline.`)
  if (capped) parts.push(`Capped the batch at ${OUTREACH_MAX_LIMIT}.`)
  parts.push("Nothing was sent.")
  return parts.join(" ")
}

export async function runOutreach(limitInput?: unknown): Promise<OutreachRunResult> {
  const { limit, capped } = parseOutreachLimit(limitInput)
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const clients = await repo.listClients(profile.id)
  const prompt = await readPrompt()
  const writer = await draftingBrain()
  // Finding real people needs the web, so it needs Claude. Hephaestus never invents prospects.
  const mode: OutreachMode = anthropicConfigured()
    ? writer === "hephaestus"
      ? "claude+hephaestus"
      : "anthropic"
    : "local"
  let note: string | null = null

  let drafts: OutreachDraft[] = []
  let discarded: { company: string; reason: string }[] = []
  let skipped = 0
  let model: string | null = null
  let failure: string | null = null

  try {
    if (mode !== "local") {
      let generated = await researchProspects(prompt, profile, clients, limit, mode === "anthropic")
      model = generated.model
      if (mode === "claude+hephaestus") {
        try {
          generated = await writeMessages("hephaestus", prompt, profile, generated.drafts)
          model = `research: ${model}; drafts: ${generated.model}`
        } catch (error) {
          note = `Hephaestus couldn't write the drafts (${error instanceof Error ? error.message : "failed"}), so Claude wrote them.`
          generated = await writeMessages("anthropic", prompt, profile, generated.drafts)
          model = `research and drafts: ${model}`
        }
      }
      const known = knownKeys(clients)
      const seen = new Set<string>()
      for (const draft of generated.drafts) {
        if (drafts.length >= limit) break
        const key = companyKey(draft.company)
        if (!key || known.has(key) || seen.has(key)) {
          skipped += 1
          continue
        }
        const invalid = validateOutreachDraft(draft)
        if (invalid) {
          discarded.push({ company: draft.company || "(unnamed)", reason: invalid })
          continue
        }
        seen.add(key)
        drafts.push(draft)
      }
    } else {
      note = "Connect Claude in Connections so Outreach can find real prospects on the web. These come from the built-in public-source list."
      const planned = planLocal(profile, clients, limit)
      drafts = planned.drafts
      discarded = planned.discarded
      skipped = planned.skipped
    }
  } catch (error) {
    failure = error instanceof Error ? error.message : "Outreach failed"
  }

  if (failure || (drafts.length === 0 && skipped === 0)) {
    const message = failure || discarded[0]?.reason || "Outreach produced no drafts."
    await repo.insertAgentRun({
      user_id: profile.id,
      agent_name: "outreach",
      input: {
        prompt_file: "prompts/outreach.txt",
        mode,
        model,
        limit,
        skills: profile.skills,
        niches: profile.target_niches,
      },
      output: { summary: message, error: message, prompt_file: "prompts/outreach.txt" },
      status: "failed",
    })
    throw new OutreachError(message, mode === "local" ? 500 : 502)
  }

  const created = await repo.insertOutreachBatch(
    drafts.map((draft) => ({
      user_id: profile.id,
      name: draft.name,
      company: draft.company,
      email: draft.email,
      linkedin_url: draft.linkedin_url,
      notes: draft.notes,
      channel: draft.channel,
      subject: draft.subject,
      body: draft.body,
    })),
  )

  const message = [summarize(created.length, discarded.length, skipped, capped), note].filter(Boolean).join(" ")
  const output: JsonObject = {
    summary: message,
    mode,
    model,
    limit,
    inserted: created.map((row) => row.client.company),
    discarded: discarded.map((row) => `${row.company}: ${row.reason}`),
    skipped,
    prompt_file: "prompts/outreach.txt",
  }
  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "outreach",
    input: {
      prompt_file: "prompts/outreach.txt",
      mode,
      model,
      limit,
      skills: profile.skills,
      niches: profile.target_niches,
    },
    output,
    status: "completed",
  })

  return {
    ok: true,
    mode,
    model,
    limit,
    capped,
    inserted: created.map((row) => ({
      client_id: row.client.id,
      message_id: row.message.id,
      name: row.client.name ?? "",
      company: row.client.company ?? "",
      channel: row.message.channel ?? "email",
    })),
    discarded,
    skipped,
    message,
  }
}

function companyFromTitle(title: string): string {
  const parts = title.split(/\bfor\b/i)
  const tail = parts.length > 1 ? parts[parts.length - 1].trim() : title.trim()
  return tail.replace(/[.]+$/, "").slice(0, 80) || title.slice(0, 80)
}

/** One draft from a client-lead opportunity. Does not send, and does not run the prospect batch. */
export async function draftOutreachForOpportunity(opportunityId: string): Promise<{
  skipped: boolean
  reason?: string
  client_id?: string
  message_id?: string
  company?: string
}> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const opportunities = await repo.listOpportunities(profile.id)
  const opportunity = opportunities.find((row) => row.id === opportunityId)
  if (!opportunity) throw new OutreachError("Opportunity not found.", 404)
  if (opportunity.type !== "client_lead") {
    throw new OutreachError("Outreach drafts a client lead. This opportunity is a different type.", 400)
  }
  const clients = await repo.listClients(profile.id)
  const slug = `opportunity:${opportunity.id}`
  if (knownKeys(clients).has(`slug:${slug}`)) {
    return { skipped: true, reason: "A draft for this opportunity is already in the pipeline." }
  }
  const research = textField(opportunity.raw_data, "research_notes") ?? opportunity.description ?? ""
  const plan = textField(opportunity.raw_data, "action_plan") ?? "Wait for an answer before writing a second note."
  const source = textField(opportunity.raw_data, "source_label") ?? "Opportunity note already on the desk"
  const company = companyFromTitle(opportunity.title)
  const author = authorName(profile)
  const draft: OutreachDraft = {
    slug,
    name: "Operations lead",
    company,
    email: null,
    linkedin_url: null,
    channel: "email",
    subject: opportunity.title.slice(0, 120),
    body: `Operations lead, this draft is for ${company} and for nobody else. ${opportunity.description ?? opportunity.title} ${research} ${author} would write the one-page scope and then stop. The next step already on the card is: ${plan} Nothing here has been sent.`,
    notes: [
      `Public source: ${source}`,
      `Research: ${research}`,
      "Follow-up, which you send yourself: if they answer, the next draft is the one-page scope, and you still send it.",
      `Fit: ${profile.skills[0] ?? "no skill listed"}.`,
      `Ref: ${slug}`,
    ].join("\n"),
  }
  const invalid = validateOutreachDraft(draft)
  if (invalid) throw new OutreachError(invalid, 422)
  const created = await repo.insertOutreachBatch([
    {
      user_id: profile.id,
      name: draft.name,
      company: draft.company,
      email: draft.email,
      linkedin_url: draft.linkedin_url,
      notes: draft.notes,
      channel: draft.channel,
      subject: draft.subject,
      body: draft.body,
    },
  ])
  const row = created[0]
  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "outreach",
    input: {
      opportunity_id: opportunity.id,
      prompt_file: "prompts/outreach.txt",
      mode: "local",
      source: "coordinator",
    },
    output: {
      summary: `Draft saved for ${draft.company}. It is not sent.`,
      client_id: row.client.id,
      message_id: row.message.id,
      prompt_file: "prompts/outreach.txt",
    },
    status: "completed",
  })
  return {
    skipped: false,
    client_id: row.client.id,
    message_id: row.message.id,
    company: draft.company,
  }
}

export type { Opportunity }
