"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { WorkItem } from "@/lib/types"

export function WorkActions({ item }: { item: WorkItem }) {
  const router = useRouter()
  const [pending, setPending] = useState<"run" | "queue" | "deliver" | null>(null)
  const [amount, setAmount] = useState("")

  async function run() {
    setPending("run")
    try {
      const response = await fetch("/api/agents/producer/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ work_item_id: item.id }),
      })
      const payload = (await response.json()) as { error?: string; message?: string }
      if (!response.ok) throw new Error(payload.error || "Producer failed")
      toast.success(payload.message || "Ready for review")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Producer failed")
    } finally {
      setPending(null)
    }
  }

  async function requeue() {
    setPending("queue")
    try {
      const response = await fetch(`/api/work/${item.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "queued" }),
      })
      const payload = (await response.json()) as { error?: string; message?: string }
      if (!response.ok) throw new Error(payload.error || "Could not queue the brief")
      toast.success(payload.message || "Producer rewrote the draft for review")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not queue the brief")
    } finally {
      setPending(null)
    }
  }

  async function deliver() {
    setPending("deliver")
    try {
      const trimmed = amount.trim()
      const body = trimmed ? { amount: Number(trimmed) } : {}
      if (trimmed && !Number.isFinite(body.amount)) throw new Error("Revenue must be a number")
      const response = await fetch(`/api/work/${item.id}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      })
      const payload = (await response.json()) as { error?: string; note?: string }
      if (!response.ok) throw new Error(payload.error || "Could not mark delivered")
      toast.success(payload.note || "Delivered")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not mark delivered")
    } finally {
      setPending(null)
    }
  }

  if (item.status === "delivered") {
    return (
      <p className="text-sm text-muted-foreground">
        Marked delivered. Any revenue from this work is an internal ledger line.
      </p>
    )
  }

  return (
    <div className="space-y-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <h2 className="text-sm font-medium">Your decision</h2>
      {item.status === "queued" ? (
        <Button type="button" className="h-11" onClick={run} disabled={pending !== null}>
          {pending === "run" ? "Writing…" : "Run Producer"}
        </Button>
      ) : (
        <Button type="button" variant="outline" className="h-11" onClick={requeue} disabled={pending !== null}>
          {pending === "queue" ? "Rewriting…" : "Queue again"}
        </Button>
      )}
      {item.status === "review" ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm">
            Ledger revenue
            <Input
              inputMode="decimal"
              value={amount}
              placeholder="Optional"
              className="h-11 w-32"
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <Button type="button" className="h-11" onClick={deliver} disabled={pending !== null}>
            {pending === "deliver" ? "Recording…" : "Mark delivered"}
          </Button>
        </div>
      ) : (
        <p className="text-xs leading-5 text-muted-foreground">
          Producer writes from this brief only. Marking delivered waits until you have reviewed it.
        </p>
      )}
      <p className="text-xs leading-5 text-muted-foreground">
        A revenue amount stays on the internal ledger. No money moves.
      </p>
    </div>
  )
}
