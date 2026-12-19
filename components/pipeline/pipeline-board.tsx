"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ClientCard } from "@/components/pipeline/client-card"
import { MessageDraft } from "@/components/pipeline/message-draft"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { labelize } from "@/lib/format"
import type { Client, ClientStatus, OutreachMessage } from "@/lib/types"

const COLUMNS: { status: ClientStatus; label: string }[] = [
  { status: "lead", label: "Lead" },
  { status: "contacted", label: "Contacted" },
  { status: "replied", label: "Replied" },
  { status: "negotiating", label: "Negotiating" },
  { status: "won", label: "Won" },
  { status: "lost", label: "Lost" },
]

export function PipelineBoard({
  clients: initialClients,
  messages: initialMessages,
  revision,
}: {
  clients: Client[]
  messages: OutreachMessage[]
  revision: string
}) {
  const router = useRouter()
  const [clients, setClients] = useState(initialClients)
  const [messages, setMessages] = useState(initialMessages)
  const [seen, setSeen] = useState(revision)
  const [openId, setOpenId] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)
  if (seen !== revision) {
    setSeen(revision)
    setClients(initialClients)
    setMessages(initialMessages)
  }

  const selected = clients.find((client) => client.id === openId) ?? null
  const drafts = selected ? messages.filter((message) => message.client_id === selected.id) : []

  async function move(status: ClientStatus) {
    if (!selected || selected.status === status) return
    setMoving(true)
    const previous = clients
    setClients((current) =>
      current.map((client) => (client.id === selected.id ? { ...client, status } : client)),
    )
    try {
      const response = await fetch(`/api/clients/${selected.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      })
      const payload = (await response.json()) as { error?: string; client?: Client }
      if (!response.ok || !payload.client) {
        throw new Error(payload.error || "Could not move the card")
      }
      setClients((current) =>
        current.map((client) => (client.id === payload.client?.id ? payload.client : client)),
      )
      router.refresh()
    } catch (error) {
      setClients(previous)
      toast.error(error instanceof Error ? error.message : "Could not move the card")
    } finally {
      setMoving(false)
    }
  }

  function onDraft(message: OutreachMessage, client: Client) {
    setMessages((current) => current.map((row) => (row.id === message.id ? message : row)))
    setClients((current) => current.map((row) => (row.id === client.id ? client : row)))
    router.refresh()
  }

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        <div className="flex snap-x gap-3 md:grid md:grid-cols-3 xl:grid-cols-6">
          {COLUMNS.map((column) => {
            const rows = clients.filter((client) => client.status === column.status)
            return (
              <section
                key={column.status}
                className="w-[17rem] shrink-0 snap-start rounded-xl bg-muted/50 p-2 md:w-auto"
              >
                <header className="flex items-center justify-between px-2 py-2">
                  <h2 className="text-sm font-medium">{column.label}</h2>
                  <span className="text-xs text-muted-foreground">{rows.length}</span>
                </header>
                <div className="space-y-2">
                  {rows.length === 0 ? (
                    <p className="px-2 py-6 text-xs text-muted-foreground">Empty</p>
                  ) : (
                    rows.map((client) => (
                      <button
                        key={client.id}
                        type="button"
                        onClick={() => setOpenId(client.id)}
                        className="w-full rounded-lg bg-card p-3 text-left ring-1 ring-foreground/10 transition-colors hover:bg-accent"
                      >
                        <ClientCard client={client} />
                      </button>
                    ))
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
      <Sheet open={selected !== null} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>
                  {selected.company} · {labelize(selected.status)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                <div className="flex flex-wrap gap-2">
                  {COLUMNS.map((column) => (
                    <Button
                      key={column.status}
                      type="button"
                      variant={selected.status === column.status ? "default" : "outline"}
                      className="h-11"
                      disabled={moving || selected.status === column.status}
                      aria-pressed={selected.status === column.status}
                      onClick={() => move(column.status)}
                    >
                      {column.label}
                    </Button>
                  ))}
                </div>
                {selected.email ? <p className="text-sm">{selected.email}</p> : null}
                {selected.linkedin_url ? (
                  <a
                    href={selected.linkedin_url}
                    className="inline-block text-sm underline-offset-4 hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Public profile
                  </a>
                ) : null}
                {selected.notes ? (
                  <p className="text-sm leading-6 whitespace-pre-wrap text-muted-foreground">
                    {selected.notes}
                  </p>
                ) : null}
                <div className="space-y-2">
                  {drafts.map((message) => (
                    <MessageDraft key={message.id} message={message} onUpdated={onDraft} />
                  ))}
                  {drafts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No draft yet.</p>
                  ) : null}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
