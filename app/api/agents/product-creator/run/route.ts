import { NextResponse } from "next/server"
import { ProductCreatorError, runProductCreator } from "@/lib/agents/product-creator"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { opportunity_id?: unknown } | null
  if (!body || typeof body.opportunity_id !== "string" || !body.opportunity_id.trim()) {
    return NextResponse.json({ error: "opportunity_id is required" }, { status: 400 })
  }
  try {
    const result = await runProductCreator(body.opportunity_id.trim())
    return NextResponse.json(result)
  } catch (error) {
    const status = error instanceof ProductCreatorError ? error.status : 500
    const message = error instanceof Error ? error.message : "Product Creator failed"
    return NextResponse.json({ error: message }, { status })
  }
}
