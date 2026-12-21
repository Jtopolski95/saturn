/**
 * Saturn's two minds.
 *
 * - Hephaestus (local Qwen on this PC, project "saturn"): every draft and anything that can be done
 *   without the web. Free, private, slower.
 * - Claude (Anthropic API, with web search): research that needs the live web, such as finding real
 *   prospects, comparable products and current opportunities.
 *
 * Neither ever sends, publishes or charges anything. They write drafts the user reviews.
 */
import http from "node:http"
import { readFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { anthropicKeySync, anthropicModelSync } from "@/lib/secrets"

export type Brain = "hephaestus" | "anthropic" | "local"

const WEB_SEARCH_TOOL = "web_search_20250305"

// ---------------------------------------------------------------- Claude

export function anthropicConfigured(): boolean {
  return Boolean(anthropicKeySync())
}

export function anthropicModel(): string {
  return anthropicModelSync()
}

interface AnthropicContentBlock {
  type?: string
  text?: string
}

interface AnthropicResponse {
  content?: AnthropicContentBlock[]
  stop_reason?: string
  error?: { message?: string }
}

async function anthropicMessages(body: Record<string, unknown>): Promise<AnthropicResponse> {
  const key = anthropicKeySync()
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set")
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  })
  const payload = (await response.json()) as AnthropicResponse
  if (!response.ok) {
    const detail = payload.error?.message || response.statusText
    throw new Error(`Anthropic request failed (${response.status}): ${detail}`)
  }
  return payload
}

function textOf(payload: AnthropicResponse): string {
  // With web search, one answer arrives as several text blocks around citations: join them as-is.
  return (payload.content ?? [])
    .filter((block) => block.type === "text" && block.text)
    .map((block) => block.text)
    .join("")
    .trim()
}

export async function completeWithAnthropic(
  system: string,
  user: string,
  maxTokens = 4096,
): Promise<{ text: string; model: string }> {
  const model = anthropicModel()
  const payload = await anthropicMessages({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  })
  const text = textOf(payload)
  if (!text) throw new Error("Anthropic returned an empty response")
  return { text, model }
}

/** Claude with live web search, for research only. Its sources come back in the text it writes. */
export async function researchWithClaude(
  system: string,
  user: string,
  maxTokens = 6000,
  maxSearches = 5,
): Promise<{ text: string; model: string }> {
  const model = anthropicModel()
  const messages: { role: string; content: unknown }[] = [{ role: "user", content: user }]
  let text = ""
  for (let turn = 0; turn < 4; turn += 1) {
    const payload = await anthropicMessages({
      model,
      max_tokens: maxTokens,
      system,
      messages,
      tools: [{ type: WEB_SEARCH_TOOL, name: "web_search", max_uses: maxSearches }],
    })
    text += textOf(payload)
    // A long search can pause mid-turn; hand its content back so Claude continues where it stopped.
    if (payload.stop_reason !== "pause_turn") break
    messages.push({ role: "assistant", content: payload.content ?? [] })
  }
  if (!text.trim()) throw new Error("Claude's research returned no text")
  return { text: text.trim(), model: `${model} + web search` }
}

// ---------------------------------------------------------------- Hephaestus

export function hephaestusUrl(): string {
  return (process.env.HEPHAESTUS_URL?.trim() || "http://127.0.0.1:8800").replace(/\/+$/, "")
}

export function hephaestusKeySync(): string {
  const fromEnv = process.env.HEPHAESTUS_KEY?.trim()
  if (fromEnv) return fromEnv
  const home = process.env.HEPHAESTUS_HOME?.trim() || path.join(os.homedir(), "Hephaestus")
  try {
    return readFileSync(path.join(home, "keys", "saturn.key"), "utf8").trim()
  } catch {
    return ""
  }
}

export function hephaestusConfigured(): boolean {
  return Boolean(hephaestusKeySync())
}

interface HttpResult {
  status: number
  body: string
}

/** Plain node:http, because fetch gives up waiting for headers after 5 minutes and a CPU draft can take longer. */
function request(method: string, url: string, body: unknown, headers: Record<string, string>, timeoutMs: number): Promise<HttpResult> {
  return new Promise((resolve, reject) => {
    const target = new URL(url)
    const data = body === undefined ? undefined : Buffer.from(JSON.stringify(body))
    const req = http.request(
      {
        hostname: target.hostname,
        port: target.port || 80,
        path: `${target.pathname}${target.search}`,
        method,
        headers: { ...headers, ...(data ? { "content-type": "application/json", "content-length": String(data.length) } : {}) },
      },
      (res) => {
        const chunks: Buffer[] = []
        res.on("data", (chunk: Buffer) => chunks.push(chunk))
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }))
        res.on("error", reject)
      },
    )
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`Hephaestus did not answer within ${Math.round(timeoutMs / 1000)} s`)))
    req.on("error", reject)
    if (data) req.write(data)
    req.end()
  })
}

let healthCache = { at: 0, ok: false }

export async function hephaestusOnline(): Promise<boolean> {
  if (!hephaestusConfigured()) return false
  if (Date.now() - healthCache.at < 5000) return healthCache.ok
  let ok = false
  try {
    const res = await request("GET", `${hephaestusUrl()}/health`, undefined, {}, 2500)
    ok = res.status === 200 && Boolean((JSON.parse(res.body) as { model?: { online?: boolean } }).model?.online)
  } catch {
    ok = false
  }
  healthCache = { at: Date.now(), ok }
  return ok
}

export async function completeWithHephaestus(
  system: string,
  user: string,
  maxTokens = 3000,
  jsonMode = true,
): Promise<{ text: string; model: string }> {
  const key = hephaestusKeySync()
  if (!key) throw new Error("No Saturn key for Hephaestus. Run Setup-Hephaestus.ps1.")
  const res = await request(
    "POST",
    `${hephaestusUrl()}/v1/saturn/complete`,
    { system, user, max_tokens: maxTokens, json_mode: jsonMode },
    { "x-hephaestus-key": key },
    20 * 60 * 1000,
  )
  if (res.status !== 200) {
    let detail = res.body
    try {
      detail = (JSON.parse(res.body) as { detail?: string }).detail ?? res.body
    } catch {
      /* keep the raw body */
    }
    throw new Error(`Hephaestus refused (${res.status}): ${detail}`)
  }
  const payload = JSON.parse(res.body) as { text?: string; model?: string }
  const text = (payload.text ?? "").trim()
  if (!text) throw new Error("Hephaestus returned an empty draft")
  return { text, model: `${payload.model ?? "qwen"} via Hephaestus` }
}

// ---------------------------------------------------------------- choosing

/** Who writes drafts: Hephaestus when it's running, else Claude when a key is set, else the built-in writers. */
export async function draftingBrain(): Promise<Brain> {
  if (await hephaestusOnline()) return "hephaestus"
  if (anthropicConfigured()) return "anthropic"
  return "local"
}

export async function completeDraft(
  brain: Brain,
  system: string,
  user: string,
  maxTokens: number,
): Promise<{ text: string; model: string }> {
  if (brain === "hephaestus") return completeWithHephaestus(system, user, maxTokens, true)
  if (brain === "anthropic") return completeWithAnthropic(system, user, maxTokens)
  throw new Error("No model is available for drafting")
}

export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const source = fenced?.[1] ?? text
  const start = source.indexOf("{")
  const end = source.lastIndexOf("}")
  if (start === -1 || end <= start) {
    throw new Error("Model response did not contain JSON")
  }
  return JSON.parse(source.slice(start, end + 1))
}
