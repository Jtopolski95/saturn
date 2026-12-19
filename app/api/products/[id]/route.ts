import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"
import type { ChecklistItem } from "@/lib/types"

export const dynamic = "force-dynamic"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const body = (await request.json().catch(() => null)) as {
    status?: unknown
    launch_checklist?: unknown
  } | null
  if (!body) {
    return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  }
  if (body.status !== undefined) {
    return NextResponse.json(
      { error: "Checking the list does not publish. Status stays as it is." },
      { status: 400 },
    )
  }
  if (!Array.isArray(body.launch_checklist)) {
    return NextResponse.json({ error: "launch_checklist is required" }, { status: 400 })
  }
  const items: ChecklistItem[] = []
  for (const entry of body.launch_checklist) {
    if (!entry || typeof entry !== "object") {
      return NextResponse.json({ error: "Each checklist item needs an id, label, and done flag" }, { status: 400 })
    }
    const item = entry as { id?: unknown; label?: unknown; done?: unknown }
    if (typeof item.id !== "string" || typeof item.label !== "string" || typeof item.done !== "boolean") {
      return NextResponse.json({ error: "Each checklist item needs an id, label, and done flag" }, { status: 400 })
    }
    const label = item.label.trim()
    if (!item.id.trim() || item.id.length > 40 || !label || label.length > 180) {
      return NextResponse.json({ error: "Checklist labels must be short and specific" }, { status: 400 })
    }
    items.push({ id: item.id.trim(), label, done: item.done })
  }
  if (items.length < 1 || items.length > 12) {
    return NextResponse.json({ error: "Keep the checklist between 1 and 12 items" }, { status: 400 })
  }
  const product = await getRepository().updateProductChecklist(id, items)
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 })
  }
  return NextResponse.json({ product })
}
