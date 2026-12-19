import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [clients, messages] = await Promise.all([
    repo.listClients(profile.id),
    repo.listOutreachMessages(profile.id),
  ])
  return NextResponse.json({ clients, messages })
}
