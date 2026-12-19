import { NextResponse } from "next/server"
import { OutreachError, runOutreach } from "@/lib/agents/outreach"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const raw = await request.text()
  let body: { limit?: unknown } = {}
  if (raw.trim()) {
    try {
      body = JSON.parse(raw) as { limit?: unknown }
    } catch {
      return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
    }
  }
  try {
    const result = await runOutreach(body.limit)
    return NextResponse.json(result)
  } catch (error) {
    const status = error instanceof OutreachError ? error.status : 500
    const message = error instanceof Error ? error.message : "Outreach failed"
    return NextResponse.json({ error: message }, { status })
  }
}
