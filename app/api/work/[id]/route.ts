import { NextResponse } from "next/server"
import { ProducerError, runProducer } from "@/lib/agents/producer"
import { getRepository } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = (await request.json().catch(() => null)) as { status?: unknown; deliver?: unknown } | null
  if (!body) return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  if (body.deliver) {
    return NextResponse.json({ error: "Moving a card does not deliver the work." }, { status: 400 })
  }
  if (body.status !== "queued") {
    return NextResponse.json(
      { error: "The queue move Producer listens for is queued. Mark delivered on the review screen." },
      { status: 400 },
    )
  }
  const repo = getRepository()
  const current = await repo.getWorkItem(id)
  if (!current) return NextResponse.json({ error: "Work item not found" }, { status: 404 })
  if (current.status !== "queued") {
    const queued = await repo.setWorkStatus(id, "queued")
    if (!queued) return NextResponse.json({ error: "Work item not found" }, { status: 404 })
  }
  try {
    const produced = await runProducer(id)
    return NextResponse.json({ work_item: produced.work_item, message: produced.message })
  } catch (error) {
    const status = error instanceof ProducerError ? error.status : 500
    const message = error instanceof Error ? error.message : "Producer failed"
    return NextResponse.json({ error: message }, { status })
  }
}
