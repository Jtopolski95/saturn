import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"
import type { ClientStatus } from "@/lib/types"

export const dynamic = "force-dynamic"

const STATUSES = new Set<ClientStatus>([
  "lead",
  "contacted",
  "replied",
  "negotiating",
  "won",
  "lost",
])

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = (await request.json().catch(() => null)) as {
    status?: unknown
    send?: unknown
  } | null
  if (!body) return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  if (body.send) {
    return NextResponse.json({ error: "Moving a card does not send a message." }, { status: 400 })
  }
  if (typeof body.status !== "string" || !STATUSES.has(body.status as ClientStatus)) {
    return NextResponse.json({ error: "Status must be a pipeline stage." }, { status: 400 })
  }
  const client = await getRepository().updateClientStatus(id, body.status as ClientStatus)
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 })
  return NextResponse.json({ client })
}
