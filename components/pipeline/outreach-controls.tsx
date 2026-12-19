"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Users } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

const LIMITS = [5, 10, 15]

export function OutreachControls() {
  const router = useRouter()
  const [limit, setLimit] = useState(5)
  const [pending, setPending] = useState(false)
  const [summary, setSummary] = useState<string | null>(null)

  async function run() {
    setPending(true)
    try {
      const response = await fetch("/api/agents/outreach/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ limit }),
      })
      const payload = (await response.json()) as { ok?: boolean; message?: string; error?: string }
        if (!response.ok || !payload.ok || !payload.message) {
          throw new Error(payload.error || "Outreach failed")
        }
        setSummary(payload.message)
        toast.success(payload.message)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Outreach failed")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Batch
          <select
            className="h-11 rounded-lg bg-card px-3 ring-1 ring-foreground/10"
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value))}
            disabled={pending}
          >
            {LIMITS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <Button type="button" className="h-11" onClick={run} disabled={pending}>
          <Users />
          {pending ? "Drafting…" : "Run Outreach"}
        </Button>
      </div>
      {summary ? <p className="max-w-sm text-xs leading-5 text-muted-foreground">{summary}</p> : null}
    </div>
  )
}
