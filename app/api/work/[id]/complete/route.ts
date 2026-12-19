import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

/**
 * The user marks reviewed work delivered and may log internal revenue.
 * This route does not move money.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = (await request.json().catch(() => ({}))) as { amount?: unknown } | null
  const repo = getRepository()
  const item = await repo.getWorkItem(id)
  if (!item) return NextResponse.json({ error: "Work item not found" }, { status: 404 })
  if (item.status === "delivered") {
    return NextResponse.json({ error: "This work is already marked delivered." }, { status: 409 })
  }
  if (item.status !== "review" || !item.deliverable) {
    return NextResponse.json(
      { error: "Review a Producer deliverable before marking it delivered." },
      { status: 400 },
    )
  }

  let transaction = null
  const amount = body?.amount
  if (amount !== undefined && amount !== null && amount !== "") {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      return NextResponse.json({ error: "Revenue must be a positive ledger amount." }, { status: 400 })
    }
    const existing = await repo.revenueFor(id)
    if (existing) {
      return NextResponse.json(
        { error: "Revenue for this work is already on the ledger." },
        { status: 409 },
      )
    }
    transaction = await repo.insertRevenue({
      user_id: item.user_id,
      type: "revenue",
      amount: Math.round(amount * 100) / 100,
      description: item.title ?? "Work delivered",
      related_id: item.id,
    })
  }

  const work_item = await repo.markWorkDelivered(id)
  return NextResponse.json({
    work_item,
    transaction,
    note: transaction
      ? "Delivered. The revenue is an internal ledger line. No money moved."
      : "Delivered. No ledger line was added, and no money moved.",
  })
}
