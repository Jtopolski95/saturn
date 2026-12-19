import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"
import { expectedValue, rankByExpectedValue } from "@/lib/scoring"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const url = new URL(request.url)
  const status = url.searchParams.get("status")
  const type = url.searchParams.get("type")
  let rows = await repo.listOpportunities(profile.id)
  if (status) rows = rows.filter((row) => row.status === status)
  if (type) rows = rows.filter((row) => row.type === type)
  const ranked = rankByExpectedValue(rows).map((row) => ({
    ...row,
    score: Number(expectedValue(row).toFixed(2)),
  }))
  return NextResponse.json({ opportunities: ranked })
}
