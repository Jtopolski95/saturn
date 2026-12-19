"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/format"
import type { DeskResult } from "@/lib/desk"

const FILTERS = [
  { id: "all", label: "All" },
  { id: "scout", label: "Scout" },
  { id: "product_creator", label: "Products" },
  { id: "outreach", label: "Outreach" },
  { id: "producer", label: "Producer" },
  { id: "coordinator", label: "Coordinator" },
  { id: "tracker", label: "Tracker" },
]

export function ResultsBrowser({ items, initialTool }: { items: DeskResult[]; initialTool: string }) {
  const [tool, setTool] = useState(FILTERS.some((filter) => filter.id === initialTool) ? initialTool : "all")
  const visible = useMemo(
    () => (tool === "all" ? items : items.filter((item) => item.tool === tool)),
    [items, tool],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Button
            key={filter.id}
            type="button"
            variant={tool === filter.id ? "default" : "outline"}
            className="h-11"
            onClick={() => setTool(filter.id)}
          >
            {filter.label}
          </Button>
        ))}
      </div>
      <ul className="divide-y rounded-xl bg-card ring-1 ring-foreground/10">
        {visible.length === 0 ? (
          <li className="px-4 py-6 text-sm text-muted-foreground">No results for this tool yet.</li>
        ) : (
          visible.map((item) => (
            <li key={item.id} className="px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium capitalize">{item.title}</span>
                <StatusBadge value={item.status} />
              </div>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{item.detail}</p>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <time dateTime={item.at}>{formatDate(item.at)}</time>
                <Link href={item.href} className="underline-offset-4 hover:underline">
                  Open
                </Link>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
