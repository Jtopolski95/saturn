import { NextResponse } from "next/server"
import { CoordinatorError, runCoordinator } from "@/lib/agents/coordinator"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  try {
    const result = await runCoordinator()
    return NextResponse.json(result)
  } catch (error) {
    const status = error instanceof CoordinatorError ? error.status : 500
    const message = error instanceof Error ? error.message : "Coordinator failed"
    return NextResponse.json({ error: message }, { status })
  }
}
