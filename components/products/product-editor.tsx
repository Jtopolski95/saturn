"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { StatusBadge } from "@/components/status-badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDate, money } from "@/lib/format"
import { checklistItems } from "@/lib/products"
import type { ChecklistItem, Product } from "@/lib/types"

export function ProductEditor({ product }: { product: Product }) {
  const [items, setItems] = useState<ChecklistItem[]>(() => checklistItems(product))
  const [pendingId, setPendingId] = useState<string | null>(null)
  const done = items.filter((item) => item.done).length

  async function toggle(id: string, next: boolean) {
    const previous = items
    const updated = items.map((item) => (item.id === id ? { ...item, done: next } : item))
    setItems(updated)
    setPendingId(id)
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ launch_checklist: updated }),
      })
      const payload = (await response.json()) as { error?: string; product?: Product }
      if (!response.ok || !payload.product) {
        throw new Error(payload.error || "Could not update the checklist")
      }
      setItems(checklistItems(payload.product))
      if (payload.product.status !== product.status) {
        throw new Error("Status changed unexpectedly")
      }
    } catch (error) {
      setItems(previous)
      toast.error(error instanceof Error ? error.message : "Could not update the checklist")
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <Tabs defaultValue="copy">
        <TabsList className="h-11 max-w-full overflow-x-auto">
          <TabsTrigger value="copy" className="h-9 px-3">
            Sales copy
          </TabsTrigger>
          <TabsTrigger value="files" className="h-9 px-3">
            Assets
          </TabsTrigger>
          <TabsTrigger value="brief" className="h-9 px-3">
            Description
          </TabsTrigger>
        </TabsList>
        <TabsContent value="copy" className="mt-4">
          <article className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
            <p className="text-sm leading-7 whitespace-pre-wrap">{product.sales_copy}</p>
          </article>
        </TabsContent>
        <TabsContent value="files" className="mt-4 space-y-3">
          {(product.files ?? []).map((file) => (
            <article key={file.name} className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-medium">{file.name}</h2>
                <span className="text-xs text-muted-foreground">{file.kind}</span>
              </div>
              <pre className="mt-3 overflow-x-auto font-mono text-xs leading-6 whitespace-pre-wrap">
                {file.content}
              </pre>
            </article>
          ))}
          {(product.files ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No assets on this draft.</p>
          ) : null}
        </TabsContent>
        <TabsContent value="brief" className="mt-4">
          <article className="rounded-xl bg-card p-5 text-sm leading-7 ring-1 ring-foreground/10">
            {product.description}
          </article>
        </TabsContent>
      </Tabs>
      <aside className="space-y-4">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge value={product.status} />
            <span className="font-display text-3xl">{money(product.price ?? 0)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {product.status === "draft"
              ? "Draft. Generating and checking items does not publish it."
              : "Checklist changes do not publish or unpublish this product."}
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Platform</dt>
              <dd>{product.platform ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Opened</dt>
              <dd>{formatDate(product.created_at)}</dd>
            </div>
          </dl>
          {product.opportunity_id ? (
            <Link
              href={`/opportunities#opportunity-${product.opportunity_id}`}
              className="mt-4 inline-block text-sm underline-offset-4 hover:underline"
            >
              Related opportunity
            </Link>
          ) : null}
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-sm font-medium">
            Publish checklist {done}/{items.length}
          </h2>
          <ul className="mt-3 space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                <label className="flex min-h-11 items-start gap-3 py-1 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-[oklch(0.38_0.07_155)]"
                    checked={item.done}
                    disabled={pendingId === item.id}
                    onChange={(event) => toggle(item.id, event.target.checked)}
                  />
                  <span className={item.done ? "text-muted-foreground" : ""}>{item.label}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {done === items.length
              ? "Checklist complete. The product is still not auto-published."
              : "You complete this list. Nothing here publishes the product."}
          </p>
        </div>
      </aside>
    </div>
  )
}
