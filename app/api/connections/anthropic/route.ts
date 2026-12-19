import { NextResponse } from "next/server"
import { clearAnthropic, connectionSnapshot, saveAnthropic } from "@/lib/connections"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { api_key?: unknown; model?: unknown } | null
  const apiKey = typeof body?.api_key === "string" ? body.api_key.trim() : ""
  const model = typeof body?.model === "string" && body.model.trim() ? body.model.trim() : "claude-sonnet-4-5"
  if (!apiKey) return NextResponse.json({ error: "Paste a Claude API key." }, { status: 400 })
  try {
    await saveAnthropic(apiKey, model)
    return NextResponse.json({ connections: await connectionSnapshot(), note: "Claude key saved on this machine." })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Claude connection failed."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}

export async function DELETE() {
  await clearAnthropic()
  return NextResponse.json({ connections: await connectionSnapshot(), note: "Saved Claude key removed." })
}
