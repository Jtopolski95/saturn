import { cookies } from "next/headers"
import { getRepository } from "@/lib/db"
import type { Profile } from "@/lib/types"

export const SESSION_COOKIE = "leverage_session"

export async function getSessionProfile(): Promise<Profile | null> {
  const jar = await cookies()
  if (jar.get(SESSION_COOKIE)?.value !== "active") return null
  return getRepository().getPrimaryProfile()
}
