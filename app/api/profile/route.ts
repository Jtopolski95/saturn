import { NextResponse } from "next/server"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

function cleanList(value: unknown, label: string): string[] | null {
  if (!Array.isArray(value)) return null
  const items = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
  if (items.length > 24) {
    throw new Error(`${label} can hold up to 24 entries`)
  }
  if (items.some((item) => item.length > 80)) {
    throw new Error(`Each ${label.toLowerCase()} entry must be 80 characters or fewer`)
  }
  return items
}

export async function GET() {
  const profile = await getRepository().getPrimaryProfile()
  return NextResponse.json({ profile })
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    full_name?: unknown
    skills?: unknown
    target_niches?: unknown
  } | null
  if (!body) {
    return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  }
  try {
    const patch: {
      full_name?: string | null
      skills?: string[]
      target_niches?: string[]
    } = {}
    if (body.full_name !== undefined) {
      if (typeof body.full_name !== "string" || !body.full_name.trim()) {
        return NextResponse.json({ error: "Name is required" }, { status: 400 })
      }
      if (body.full_name.trim().length > 120) {
        return NextResponse.json({ error: "Name is too long" }, { status: 400 })
      }
      patch.full_name = body.full_name.trim()
    }
    if (body.skills !== undefined) {
      const skills = cleanList(body.skills, "Skills")
      if (!skills) {
        return NextResponse.json({ error: "Skills must be a list" }, { status: 400 })
      }
      patch.skills = skills
    }
    if (body.target_niches !== undefined) {
      const niches = cleanList(body.target_niches, "Niches")
      if (!niches) {
        return NextResponse.json({ error: "Niches must be a list" }, { status: 400 })
      }
      patch.target_niches = niches
    }
    const profile = await getRepository().getPrimaryProfile()
    const updated = await getRepository().updateProfile(profile.id, patch)
    return NextResponse.json({ profile: updated })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save profile"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
