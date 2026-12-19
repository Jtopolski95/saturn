"use client"

import { useState } from "react"
import { toast } from "sonner"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/format"
import type { Client, OutreachMessage } from "@/lib/types"

export function MessageDraft({
  message,
  onUpdated,
}: {
  message: OutreachMessage
  onUpdated: (message: OutreachMessage, client: Client) => void
}) {
  const [pending, setPending] = useState<"approve" | "sent" | "copy" | "gmail" | null>(null)

  async function post(path: string, kind: "approve" | "sent") {
    setPending(kind)
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message_id: message.id }),
      })
      const payload = (await response.json()) as {
        error?: string
        note?: string
        message?: OutreachMessage
        client?: Client
      }
      if (!response.ok || !payload.message || !payload.client) {
        throw new Error(payload.error || "Could not update the draft")
      }
      onUpdated(payload.message, payload.client)
      toast.success(payload.note || "Draft updated")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the draft")
    } finally {
      setPending(null)
    }
  }

  async function saveGmailDraft() {
    setPending("gmail")
    try {
      const response = await fetch("/api/outreach/gmail-draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message_id: message.id }),
      })
      const payload = (await response.json()) as { error?: string; note?: string }
      if (!response.ok) throw new Error(payload.error || "Gmail did not save the draft")
      toast.success(payload.note || "Saved in Gmail drafts. It was not sent.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gmail did not save the draft")
    } finally {
      setPending(null)
    }
  }

  async function copyDraft() {
    setPending("copy")
    try {
      await navigator.clipboard.writeText(message.body ?? "")
      toast.success("Copied. Paste it yourself. Nothing was sent.")
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.")
    } finally {
      setPending(null)
    }
  }

  const canApprove = message.status === "draft"
  const canRecordSend = message.status === "draft" || message.status === "approved"

  return (
    <article className="rounded-lg bg-muted/70 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge value={message.channel} />
        <StatusBadge value={message.status} />
        {message.sent_at ? (
          <span className="text-xs text-muted-foreground">Recorded {formatDate(message.sent_at)}</span>
        ) : (
          <span className="text-xs text-muted-foreground">Not sent</span>
        )}
      </div>
      <h3 className="mt-2 text-sm font-medium">{message.subject}</h3>
      <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{message.body}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {canApprove ? (
          <Button
            type="button"
            className="h-11"
            disabled={pending !== null}
            onClick={() => post("/api/outreach/approve", "approve")}
          >
            {pending === "approve" ? "Approving…" : "Approve draft"}
          </Button>
        ) : null}
        {canRecordSend ? (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={pending !== null}
            onClick={() => post("/api/outreach/mark-sent", "sent")}
          >
            {pending === "sent" ? "Recording…" : "I sent this"}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={pending !== null}
          onClick={copyDraft}
        >
          {pending === "copy" ? "Copying…" : "Copy"}
        </Button>
        {message.channel === "email" && message.status !== "sent" ? (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={pending !== null}
            onClick={saveGmailDraft}
          >
            {pending === "gmail" ? "Filing…" : "Save to Gmail drafts"}
          </Button>
        ) : null}
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Approve records your decision. I sent this records a message you already delivered. Save to Gmail drafts files the note in your Drafts folder. None of these send, post, or open LinkedIn.
      </p>
    </article>
  )
}
