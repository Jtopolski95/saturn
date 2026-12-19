"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Client } from "@/lib/types"

export function NewWorkForm({ clients }: { clients: Client[] }) {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [brief, setBrief] = useState("")
  const [clientId, setClientId] = useState("")
  const [pending, setPending] = useState(false)

  async function submit() {
    setPending(true)
    try {
      const response = await fetch("/api/work", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          brief,
          client_id: clientId || null,
        }),
      })
      const payload = (await response.json()) as {
        error?: string
        message?: string
        work_item?: { id: string }
      }
      if (!response.ok || !payload.work_item) throw new Error(payload.error || "Could not queue the brief")
      toast.success(payload.message || "Queued for review")
      setTitle("")
      setBrief("")
      router.push(`/work/${payload.work_item.id}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not queue the brief")
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      className="grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div>
        <h2 className="text-lg font-medium">New brief</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Queuing it asks Producer to write a deliverable from this text only.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="work-title">Title</Label>
        <Input id="work-title" value={title} onChange={(event) => setTitle(event.target.value)} className="h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="work-client">Client</Label>
        <select
          id="work-client"
          className="h-11 w-full rounded-lg bg-background px-3 ring-1 ring-foreground/10"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
        >
          <option value="">No client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name} · {client.company}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="work-brief">Brief</Label>
        <Textarea
          id="work-brief"
          value={brief}
          onChange={(event) => setBrief(event.target.value)}
          className="min-h-28"
          placeholder="What to produce, what to leave out, and the only sources."
        />
      </div>
      <Button type="submit" className="h-11 w-fit" disabled={pending}>
        {pending ? "Queuing…" : "Queue brief"}
      </Button>
    </form>
  )
}
