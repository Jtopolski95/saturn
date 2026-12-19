import { NextResponse } from "next/server"
import { clearSupabase, connectionSnapshot, saveSupabase } from "@/lib/connections"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    url?: unknown
    anon_key?: unknown
    service_role_key?: unknown
  } | null
  const url = typeof body?.url === "string" ? body.url.trim() : ""
  const anonKey = typeof body?.anon_key === "string" ? body.anon_key.trim() : ""
  const serviceRoleKey = typeof body?.service_role_key === "string" ? body.service_role_key.trim() : ""
  try {
    await saveSupabase({ url, anonKey, serviceRoleKey })
    return NextResponse.json({
      connections: await connectionSnapshot(),
      note: "Supabase credentials saved. The desk still uses the local database.",
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Supabase connection failed."
    return NextResponse.json({ error: message }, { status: 400 })
  }
}

export async function DELETE() {
  await clearSupabase()
  return NextResponse.json({ connections: await connectionSnapshot(), note: "Supabase credentials removed." })
}
