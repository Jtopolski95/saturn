import { FileRepository } from "@/lib/db/file-repository"
import type { SaturnRepository } from "@/lib/db/repository"

const globalForDb = globalThis as unknown as {
  saturnRepository?: SaturnRepository
}

export function getRepository(): SaturnRepository {
  const existing = globalForDb.saturnRepository
  if (existing) return existing
  const created = new FileRepository()
  globalForDb.saturnRepository = created
  return created
}

export type { SaturnRepository } from "@/lib/db/repository"
