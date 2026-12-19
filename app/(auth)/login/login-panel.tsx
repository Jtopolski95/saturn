"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

export function LoginPanel({
  name,
  skills,
  niches,
}: {
  name: string
  skills: string[]
  niches: string[]
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function enter() {
    setPending(true)
    setError(null)
    try {
      const response = await fetch("/api/session", { method: "POST" })
      if (!response.ok) throw new Error("Could not start the session")
      const next = new URLSearchParams(window.location.search).get("next") || "/"
      window.location.href = next.startsWith("/") && !next.startsWith("//") ? next : "/"
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not start the session")
      setPending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <p className="font-display text-4xl text-foreground md:hidden">Leverage</p>
      <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
        Local profile
      </p>
      <h1 className="mt-2 font-display text-5xl tracking-tight">{name}</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        No password in this phase. Enter the workspace to review the ledger, the ranked feed, and Scout.
      </p>
      <div className="mt-6">
        <p className="text-xs text-muted-foreground">Skills</p>
        <p className="mt-1 text-sm">{skills.join(" · ")}</p>
        <p className="mt-3 text-xs text-muted-foreground">Niches</p>
        <p className="mt-1 text-sm">{niches.join(" · ")}</p>
      </div>
      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
      <Button type="button" className="mt-8 h-12 w-full" onClick={enter} disabled={pending}>
        {pending ? "Entering…" : "Enter workspace"}
      </Button>
    </div>
  )
}
