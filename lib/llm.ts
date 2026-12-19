import { anthropicKeySync, anthropicModelSync } from "@/lib/secrets"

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
  error?: { message?: string }
}

export async function completeWithAnthropic(
  system: string,
  user: string,
  maxTokens = 4096,
): Promise<{ text: string; model: string }> {
  const key = anthropicKeySync()
  if (!key) {
    throw new Error("ANTHROPIC_API_KEY is not set")
  }
  const model = anthropicModel()
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: user }],
    }),
  })
  const payload = (await response.json()) as AnthropicResponse
  if (!response.ok) {
    const detail = payload.error?.message || response.statusText
    throw new Error(`Anthropic request failed (${response.status}): ${detail}`)
  }
  const text = (payload.content ?? [])
    .filter((block) => block.type === "text" && block.text)
    .map((block) => block.text)
    .join("\n")
    .trim()
  if (!text) throw new Error("Anthropic returned an empty response")
  return { text, model }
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
