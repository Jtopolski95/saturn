import { NextResponse } from "next/server"
import { ProducerError, runProducer } from "@/lib/agents/producer"
import { getRepository } from "@/lib/db"
import { section12Violation } from "@/lib/section12"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const items = await repo.listWorkItems(profile.id)
  return NextResponse.json({ work_items: items })
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    title?: unknown
    brief?: unknown
    client_id?: unknown
    status?: unknown
  } | null
  if (!body) return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  if (body.status !== undefined && body.status !== "queued") {
    return NextResponse.json(
      { error: "New work starts queued. Delivery is a separate decision." },
      { status: 400 },
    )
  }
  const title = typeof body.title === "string" ? body.title.trim() : ""
  const brief = typeof body.brief === "string" ? body.brief.trim() : ""
  if (title.length < 4 || title.length > 140) {
    return NextResponse.json({ error: "Title needs to name the job." }, { status: 400 })
  }
  if (brief.length < 40) {
    return NextResponse.json({ error: "The brief is too short to execute without inventing the job." }, { status: 400 })
  }
  const blocked = section12Violation(brief, 0)
  if (blocked) return NextResponse.json({ error: blocked }, { status: 422 })

  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  let clientId: string | null = null
  if (body.client_id !== undefined && body.client_id !== null && body.client_id !== "") {
    if (typeof body.client_id !== "string") {
      return NextResponse.json({ error: "client_id must be a string" }, { status: 400 })
    }
    const clients = await repo.listClients(profile.id)
    if (!clients.some((client) => client.id === body.client_id)) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }
    clientId = body.client_id
  }
  const created = await repo.insertWorkItem({
    user_id: profile.id,
    client_id: clientId,
    title,
    brief,
  })
  try {
    const produced = await runProducer(created.id)
    return NextResponse.json({ work_item: produced.work_item, message: produced.message }, { status: 201 })
  } catch (error) {
    const status = error instanceof ProducerError ? error.status : 500
    const message = error instanceof Error ? error.message : "Producer failed"
    return NextResponse.json({ work_item: created, error: message }, { status })
  }
}
