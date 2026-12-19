"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ListOrdered } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"

export function RunCoordinatorButton({ autoMode }: { autoMode: boolean }) {
  const router = useRouter()
  const [enabled, setEnabled] = useState(autoMode)
  const [pending, setPending] = useState<"run" | "mode" | null>(null)
  const [summary, setSummary] = useState<string | null>(null)

  async function setMode(next: boolean) {
    setEnabled(next)
    setPending("mode")
    try {
      const response = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ auto_mode: next }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not save auto-mode")
      toast.success(next ? "Auto-mode on. Drafts only." : "Auto-mode off.")
      router.refresh()
    } catch (error) {
      setEnabled(!next)
      toast.error(error instanceof Error ? error.message : "Could not save auto-mode")
    } finally {
      setPending(null)
    }
  }

  async function run() {
    setPending("run")
    try {
      const response = await fetch("/api/agents/coordinator/run", { method: "POST" })
      const payload = (await response.json()) as { error?: string; message?: string; ok?: boolean }
      if (!response.ok || !payload.ok || !payload.message) {
        throw new Error(payload.error || "Coordinator failed")
      }
      setSummary(payload.message)
      toast.success(payload.message)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Coordinator failed")
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="space-y-3">
      <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
        <span>Auto-mode</span>
        <Switch checked={enabled} onCheckedChange={setMode} disabled={pending !== null} />
      </label>
      <Button type="button" className="h-11" onClick={run} disabled={pending !== null}>
        <ListOrdered />
        {pending === "run" ? "Prioritizing…" : "Run Coordinator"}
      </Button>
      {summary ? <p className="text-xs leading-5 text-muted-foreground">{summary}</p> : null}
    </div>
  )
}
