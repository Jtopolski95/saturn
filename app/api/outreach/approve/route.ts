import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { message_id?: unknown; send?: unknown } | null
  if (!body || typeof body.message_id !== "string" || !body.message_id.trim()) {
    return NextResponse.json({ error: "message_id is required" }, { status: 400 })
  }
  if (body.send) {
    return NextResponse.json({ error: "Approving does not send the draft." }, { status: 400 })
  }
  const result = await getRepository().approveOutreach(body.message_id.trim())
  if (!result) return NextResponse.json({ error: "Draft not found" }, { status: 404 })
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.http })
  return NextResponse.json({
    message: result.message,
    client: result.client,
    note: "Approved. The draft has not been sent.",
  })
}
