"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Compass } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import type { ScoutRunResult } from "@/lib/types"

export function RunScoutButton({
  onComplete,
  label = "Run Scout Now",
}: {
  onComplete?: (result: ScoutRunResult) => void
  label?: string
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function run() {
    setPending(true)
    try {
      const response = await fetch("/api/agents/scout/run", { method: "POST" })
      const payload = (await response.json()) as ScoutRunResult | { error?: string }
      if (!response.ok || !("ok" in payload)) {
        throw new Error("error" in payload && payload.error ? payload.error : "Scout failed")
      }
      toast.success(payload.message)
      onComplete?.(payload)
      router.refresh()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Scout failed"
      toast.error(message)
    } finally {
      setPending(false)
    }
  }

  return (
    <Button type="button" className="h-11" onClick={run} disabled={pending}>
      <Compass />
      {pending ? "Scouting…" : label}
    </Button>
  )
}
