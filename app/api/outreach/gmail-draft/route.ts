import { NextResponse } from "next/server"
import { createGmailDraft } from "@/lib/gmail"
import { getRepository } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Places an outreach note in the user's Gmail drafts folder.
 * It does not call Gmail's send endpoint.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { message_id?: unknown } | null
  const messageId = typeof body?.message_id === "string" ? body.message_id : ""
  if (!messageId) return NextResponse.json({ error: "Missing message." }, { status: 400 })

  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [messages, clients] = await Promise.all([
    repo.listOutreachMessages(profile.id),
    repo.listClients(profile.id),
  ])
  const message = messages.find((row) => row.id === messageId)
  if (!message) return NextResponse.json({ error: "Draft not found." }, { status: 404 })
  if (message.channel !== "email") {
    return NextResponse.json({ error: "Gmail drafts are for email notes." }, { status: 400 })
  }
  if (message.status === "sent") {
    return NextResponse.json({ error: "This note is already recorded as sent." }, { status: 409 })
  }
  const client = clients.find((row) => row.id === message.client_id)
  const to = client?.email?.trim() ?? ""
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ error: "This prospect has no email address. Copy the note and send it yourself." }, { status: 400 })
  }
  const subject = message.subject?.trim() || "Note"
  const text = message.body?.trim() || ""
  if (text.length < 20) return NextResponse.json({ error: "The note is too short to file." }, { status: 400 })

  try {
    const draftId = await createGmailDraft({ to, subject, body: text })
    return NextResponse.json({
      ok: true,
      draft_id: draftId,
      note: "Saved in Gmail drafts. It was not sent.",
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Gmail did not save the draft."
    const status = detail === "Gmail is not connected." ? 400 : 502
    return NextResponse.json({ error: detail }, { status })
  }
}
