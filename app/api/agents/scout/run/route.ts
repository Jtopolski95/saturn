import { NextResponse } from "next/server"
import { runScout } from "@/lib/agents/scout"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const result = await runScout()
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scout failed"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
