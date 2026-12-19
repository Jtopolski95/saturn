import { NextResponse } from "next/server"
import { connectionSnapshot } from "@/lib/connections"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json({ connections: await connectionSnapshot() })
}
