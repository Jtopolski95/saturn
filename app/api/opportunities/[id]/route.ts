import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"
import type { OpportunityStatus } from "@/lib/types"

const STATUSES = new Set<OpportunityStatus>([
  "new",
  "saved",
  "in_progress",
  "completed",
  "dismissed",
])

export const dynamic = "force-dynamic"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = (await request.json().catch(() => null)) as { status?: string } | null
  if (!body?.status || !STATUSES.has(body.status as OpportunityStatus)) {
    return NextResponse.json(
      { error: "status must be new, saved, in_progress, completed, or dismissed" },
      { status: 400 },
    )
  }
  const updated = await getRepository().updateOpportunity(id, {
    status: body.status as OpportunityStatus,
  })
  if (!updated) {
    return NextResponse.json({ error: "Opportunity not found" }, { status: 404 })
  }
  return NextResponse.json({ opportunity: updated })
}
