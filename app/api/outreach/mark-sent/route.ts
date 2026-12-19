import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

/**
 * Records that the user already sent the draft themselves.
 * This route does not open a network connection to an inbox, LinkedIn, or any other channel.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { message_id?: unknown } | null
  if (!body || typeof body.message_id !== "string" || !body.message_id.trim()) {
    return NextResponse.json({ error: "message_id is required" }, { status: 400 })
  }
  const result = await getRepository().markOutreachSent(body.message_id.trim())
  if (!result) return NextResponse.json({ error: "Draft not found" }, { status: 404 })
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.http })
  return NextResponse.json({
    message: result.message,
    client: result.client,
    note: "Marked sent. The desk did not deliver it.",
  })
}
