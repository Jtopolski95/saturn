"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { OpportunityCard } from "@/components/opportunities/opportunity-card"
import { RunScoutButton } from "@/components/opportunities/run-scout-button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { labelize } from "@/lib/format"
import { rankByExpectedValue } from "@/lib/scoring"
import type { Opportunity, OpportunityStatus, OpportunityType, ScoutRunResult } from "@/lib/types"

const TYPES: OpportunityType[] = [
  "gig",
  "product_idea",
  "client_lead",
  "arbitrage",
  "other",
]

export function OpportunityFeed({
  initial,
  revision,
  productsByOpportunity,
}: {
  initial: Opportunity[]
  revision: string
  productsByOpportunity: Record<string, { id: string; title: string | null }>
}) {
  const router = useRouter()
  const [rows, setRows] = useState(initial)
  const [seen, setSeen] = useState(revision)
  if (seen !== revision) {
    setSeen(revision)
    setRows(initial)
  }
  const [status, setStatus] = useState("active")
  const [type, setType] = useState("all")
  const [query, setQuery] = useState("")
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [lastRun, setLastRun] = useState<ScoutRunResult | null>(null)

  const ranked = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = rows.filter((row) => {
      const statusOk =
        status === "all" ||
        (status === "active"
          ? row.status === "new" || row.status === "saved" || row.status === "in_progress"
          : row.status === status)
      const typeOk = type === "all" || row.type === type
      const text = `${row.title} ${row.description ?? ""}`.toLowerCase()
      return statusOk && typeOk && (!needle || text.includes(needle))
    })
    return rankByExpectedValue(filtered)
  }, [rows, status, type, query])

  async function onStatus(id: string, next: OpportunityStatus) {
    setPendingId(id)
    try {
      const response = await fetch(`/api/opportunities/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      })
      const payload = (await response.json()) as {
        opportunity?: Opportunity
        error?: string
      }
      if (!response.ok || !payload.opportunity) {
        throw new Error(payload.error || "Could not update")
      }
      setRows((current) =>
        current.map((row) => (row.id === id ? payload.opportunity! : row)),
      )
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update")
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs text-muted-foreground">
            Status
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="mt-1 h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="saved">Saved</SelectItem>
                <SelectItem value="in_progress">In progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            Type
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="mt-1 h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {TYPES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {labelize(item)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            Search
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Title or notes"
              className="mt-1 h-11"
            />
          </label>
        </div>
        <RunScoutButton onComplete={setLastRun} />
      </div>
      <p className="text-xs text-muted-foreground">
        Ranked by (estimated revenue / estimated hours) × confidence. {ranked.length} shown.
      </p>
      {lastRun ? (
        <div className="rounded-xl bg-card p-4 text-sm ring-1 ring-foreground/10">
          <p className="font-medium">{lastRun.message}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {lastRun.mode === "anthropic"
              ? `Model ${lastRun.model}. Server re-ranked the results.`
              : "Local ranker. Set ANTHROPIC_API_KEY to use the Scout prompt with Claude."}
          </p>
          {lastRun.inserted.length ? (
            <ul className="mt-3 space-y-1">
              {lastRun.inserted.map((item) => (
                <li key={item.id}>
                  {item.title}{" "}
                  <span className="text-muted-foreground">${Math.round(item.score)}/hr</span>
                </li>
              ))}
            </ul>
          ) : null}
          {lastRun.discarded.length ? (
            <details className="mt-3">
              <summary className="cursor-pointer text-muted-foreground">
                Held back ({lastRun.discarded.length})
              </summary>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                {lastRun.discarded.map((item) => (
                  <li key={`${item.title}-${item.reason}`}>
                    {item.title}: {item.reason}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}
      {ranked.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
          Nothing in this filter. Run Scout or clear the search.
        </p>
      ) : (
        <div className="grid gap-3">
          {ranked.map((opportunity) => (
            <OpportunityCard
              key={`${opportunity.id}-${opportunity.updated_at}`}
              opportunity={opportunity}
              product={
                opportunity.id in productsByOpportunity
                  ? productsByOpportunity[opportunity.id]
                  : null
              }
              pending={pendingId === opportunity.id}
              onStatus={(next) => onStatus(opportunity.id, next)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
