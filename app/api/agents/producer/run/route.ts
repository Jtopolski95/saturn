import { NextResponse } from "next/server"
import { ProducerError, runProducer } from "@/lib/agents/producer"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { work_item_id?: unknown } | null
  if (!body || typeof body.work_item_id !== "string" || !body.work_item_id.trim()) {
    return NextResponse.json({ error: "work_item_id is required" }, { status: 400 })
  }
  try {
    const result = await runProducer(body.work_item_id.trim())
    return NextResponse.json(result)
  } catch (error) {
    const status = error instanceof ProducerError ? error.status : 500
    const message = error instanceof Error ? error.message : "Producer failed"
    return NextResponse.json({ error: message }, { status })
  }
}
