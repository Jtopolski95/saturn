import { promises as fs } from "node:fs"
import path from "node:path"
import { buildLocalDeliverable } from "@/lib/agents/local-producer"
import { getRepository } from "@/lib/db"
import { completeDraft, draftingBrain, extractJson, type Brain } from "@/lib/llm"
import { section12Violation } from "@/lib/section12"
import type { JsonObject, WorkItem } from "@/lib/types"

export class ProducerError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const FILLER = /\b(lorem ipsum|placeholder text|todo\b|tbd\b|\[insert|your text here)\b/i

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export function validateDeliverable(brief: string, deliverable: string, notes: string): string | null {
  if (deliverable.length < 280) return "The deliverable is too thin to review."
  if (FILLER.test(`${deliverable}\n${notes}`)) return "The deliverable still has placeholder copy."
  const sample = brief.replace(/\s+/g, " ").trim().slice(0, 48)
  if (sample.length >= 24 && !deliverable.includes(sample.slice(0, 24))) {
    return "The deliverable does not stay with the brief."
  }
  if (/do not recommend a purchase/i.test(brief) && /\bi recommend\b/i.test(deliverable)) {
    return "The brief says not to recommend a purchase."
  }
  if (/do not invent a persona/i.test(brief) && /\bpersona named\b/i.test(deliverable)) {
    return "The brief says not to invent a persona."
  }
  return section12Violation(`${brief}\n${deliverable}\n${notes}`, 0)
}

async function readPrompt(): Promise<string> {
  return fs.readFile(path.join(process.cwd(), "prompts", "producer.txt"), "utf8")
}

async function fromModel(brain: Brain, prompt: string, item: WorkItem, who: string): Promise<{
  deliverable: string
  notes: string
  model: string
}> {
  const user = [
    `Client: ${who}`,
    `Title: ${item.title ?? "Untitled"}`,
    "Brief, and the only source you may use:",
    item.brief ?? "",
    "",
    "Return strict JSON only:",
    JSON.stringify(
      {
        deliverable: "the work itself, faithful to the brief",
        notes: "decisions, assumptions, and a tracker note. Do not invent requirements.",
        questions: ["only if the brief is ambiguous"],
      },
      null,
      2,
    ),
    "Do not recommend, send, publish, or deliver to the client. This is a draft for the user to review.",
    "Do not add survey sites, reward apps, microtask platforms, MLMs, or banned automation.",
  ].join("\n")
  const completion = await completeDraft(brain, prompt, user, brain === "hephaestus" ? 4000 : 8000)
  const record = asRecord(extractJson(completion.text))
  if (!record) throw new ProducerError("Producer JSON was not an object.", 502)
  const questions = Array.isArray(record.questions)
    ? record.questions.map((entry) => asString(entry)).filter(Boolean)
    : []
  const notes = [asString(record.notes), questions.length ? `Questions: ${questions.join(" ")}` : ""]
    .filter(Boolean)
    .join(" ")
  return { deliverable: asString(record.deliverable), notes, model: completion.model }
}

export interface ProducerRunResult {
  ok: true
  mode: Brain
  model: string | null
  work_item: WorkItem
  message: string
}

export async function runProducer(workItemId: string): Promise<ProducerRunResult> {
  const repo = getRepository()
  const item = await repo.getWorkItem(workItemId)
  if (!item) throw new ProducerError("Work item not found.", 404)
  if (item.status === "delivered") {
    throw new ProducerError("This work is already marked delivered.", 400)
  }
  if (item.status !== "queued") {
    throw new ProducerError("Producer runs when the item is queued.", 400)
  }
  const brief = item.brief?.trim() ?? ""
  if (brief.length < 40) {
    throw new ProducerError("The brief is too short to execute without inventing the job.", 422)
  }

  const profile = await repo.getPrimaryProfile()
  const clients = await repo.listClients(item.user_id)
  const client = clients.find((row) => row.id === item.client_id)
  const who = client ? `${client.name ?? "Client"} at ${client.company ?? "the company"}` : "No client on the item"
  const prompt = await readPrompt()
  const mode: Brain = await draftingBrain()
  let deliverable = ""
  let notes = ""
  let model: string | null = null
  let failure: string | null = null

  const blocked = section12Violation(brief, 0)
  if (blocked) failure = blocked

  if (!failure) {
    try {
      if (mode !== "local") {
        const generated = await fromModel(mode, prompt, item, who)
        deliverable = generated.deliverable
        notes = generated.notes
        model = generated.model
      } else {
        const local = buildLocalDeliverable({
          title: item.title ?? "Work",
          brief,
          clientName: client?.name ?? null,
          company: client?.company ?? null,
        })
        if ("blocked" in local) {
          failure = local.blocked
        } else {
          deliverable = local.deliverable
          notes = local.notes
        }
      }
      if (!failure) {
        const invalid = validateDeliverable(brief, deliverable, notes)
        if (invalid) failure = invalid
      }
    } catch (error) {
      failure = error instanceof Error ? error.message : "Producer failed"
    }
  }

  if (failure) {
    await repo.insertAgentRun({
      user_id: profile.id,
      agent_name: "producer",
      input: {
        work_item_id: item.id,
        title: item.title,
        prompt_file: "prompts/producer.txt",
        mode,
        model,
      },
      output: { summary: failure, error: failure, prompt_file: "prompts/producer.txt" },
      status: "failed",
    })
    throw new ProducerError(failure, failure === blocked ? 422 : mode === "local" ? 500 : 502)
  }

  const saved = await repo.saveProducerResult(item.id, {
    deliverable,
    agent_notes: notes,
    status: "review",
  })
  if (!saved) throw new ProducerError("Work item not found.", 404)
  const message = `Ready for review: ${saved.title}. It is not delivered.`
  const output: JsonObject = {
    summary: message,
    mode,
    model,
    work_item_id: saved.id,
    status: saved.status,
    prompt_file: "prompts/producer.txt",
  }
  await repo.insertAgentRun({
    user_id: profile.id,
    agent_name: "producer",
    input: {
      work_item_id: item.id,
      title: item.title,
      prompt_file: "prompts/producer.txt",
      mode,
      model,
    },
    output,
    status: "completed",
  })
  return { ok: true, mode, model, work_item: saved, message }
}
