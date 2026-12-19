import { NextResponse } from "next/server"
import { validateProductDraft } from "@/lib/agents/product-creator"
import type { LocalProductDraft } from "@/lib/agents/local-product"
import { getRepository } from "@/lib/db"
import { section12Violation } from "@/lib/section12"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | (Partial<LocalProductDraft> & { opportunity_id?: unknown })
    | null
  if (!body) {
    return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  }
  if ("status" in body && body.status !== undefined && body.status !== "draft") {
    return NextResponse.json(
      { error: "New products are saved as drafts. Publishing is a separate decision." },
      { status: 400 },
    )
  }

  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  let opportunityId: string | null = null
  let contextText = ""
  let capital = 0
  if (body.opportunity_id !== undefined && body.opportunity_id !== null) {
    if (typeof body.opportunity_id !== "string") {
      return NextResponse.json({ error: "opportunity_id must be a string" }, { status: 400 })
    }
    const opportunity = (await repo.listOpportunities(profile.id)).find(
      (row) => row.id === body.opportunity_id,
    )
    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 })
    }
    if (opportunity.type !== "product_idea") {
      return NextResponse.json(
        { error: "Link a product only to an opportunity of type product_idea." },
        { status: 400 },
      )
    }
    opportunityId = opportunity.id
    contextText = `${opportunity.title ?? ""}\n${opportunity.description ?? ""}`
    capital = opportunity.capital_required ?? 0
    const blocked = section12Violation(contextText, capital)
    if (blocked) {
      return NextResponse.json({ error: blocked }, { status: 422 })
    }
  }

  const draft: LocalProductDraft = {
    title: typeof body.title === "string" ? body.title.trim() : "",
    description: typeof body.description === "string" ? body.description.trim() : "",
    sales_copy: typeof body.sales_copy === "string" ? body.sales_copy.trim() : "",
    price: typeof body.price === "number" ? body.price : Number.NaN,
    files: Array.isArray(body.files) ? body.files : [],
    platform: typeof body.platform === "string" ? body.platform.trim() : "",
    launch_checklist: Array.isArray(body.launch_checklist)
      ? body.launch_checklist.map((item) => ({
          id: item.id,
          label: item.label,
          done: false,
        }))
      : [],
  }
  const invalid = validateProductDraft(draft, { text: contextText, capitalRequired: capital })
  if (invalid) {
    return NextResponse.json({ error: invalid }, { status: 400 })
  }
  const product = await repo.insertProduct({
    user_id: profile.id,
    opportunity_id: opportunityId,
    ...draft,
  })
  return NextResponse.json(
    { product, message: `Draft saved: ${product.title}. It is not published.` },
    { status: 201 },
  )
}
