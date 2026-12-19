import { NextResponse } from "next/server"
import { clearGoogle, connectionSnapshot, saveGoogleClient } from "@/lib/connections"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    client_id?: unknown
    client_secret?: unknown
  } | null
  const clientId = typeof body?.client_id === "string" ? body.client_id.trim() : ""
  const clientSecret = typeof body?.client_secret === "string" ? body.client_secret.trim() : ""
  try {
    await saveGoogleClient(clientId, clientSecret)
    return NextResponse.json({
      connections: await connectionSnapshot(),
      note: "Google OAuth client saved. Connect Gmail when you are ready.",
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the Google client."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}

export async function DELETE() {
  await clearGoogle()
  return NextResponse.json({ connections: await connectionSnapshot(), note: "Gmail connection removed." })
}
