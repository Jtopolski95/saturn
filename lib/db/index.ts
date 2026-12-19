import { FileRepository } from "@/lib/db/file-repository"
import type { LeverageRepository } from "@/lib/db/repository"

const globalForDb = globalThis as unknown as {
  leverageRepository?: LeverageRepository
}

export function getRepository(): LeverageRepository {
  const existing = globalForDb.leverageRepository
  if (existing) return existing
  const created = new FileRepository()
  globalForDb.leverageRepository = created
  return created
}

export type { LeverageRepository } from "@/lib/db/repository"
