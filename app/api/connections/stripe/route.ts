import { NextResponse } from "next/server"
import { clearStripe, connectionSnapshot, saveStripe } from "@/lib/connections"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { secret_key?: unknown } | null
  const secretKey = typeof body?.secret_key === "string" ? body.secret_key.trim() : ""
  if (!secretKey) return NextResponse.json({ error: "Paste a Stripe secret or restricted key." }, { status: 400 })
  try {
    await saveStripe(secretKey)
    return NextResponse.json({
      connections: await connectionSnapshot(),
      note: "Stripe account linked. Leverage can read the account name. It does not create charges or payouts.",
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stripe connection failed."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}

export async function DELETE() {
  await clearStripe()
  return NextResponse.json({ connections: await connectionSnapshot(), note: "Stripe key removed." })
}
