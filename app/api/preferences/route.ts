import { NextResponse } from "next/server"
import { isAgentName } from "@/lib/agents/roster"
import { getRepository } from "@/lib/db"
import type { PreferencesPatch } from "@/lib/db/repository"

export const dynamic = "force-dynamic"

export async function GET() {
  const preferences = await getRepository().getPreferences()
  return NextResponse.json({
    preferences,
    anthropic_configured: Boolean(process.env.ANTHROPIC_API_KEY),
  })
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    notifications?: {
      scout_alerts?: unknown
      pipeline_replies?: unknown
      weekly_summary?: unknown
    }
    auto_mode?: unknown
    agents?: Record<string, { enabled?: unknown; standing_rule?: unknown }>
  } | null
  if (!body) {
    return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 })
  }

  const patch: PreferencesPatch = {}
  if (body.auto_mode !== undefined) {
    if (typeof body.auto_mode !== "boolean") {
      return NextResponse.json({ error: "auto_mode must be true or false" }, { status: 400 })
    }
    patch.auto_mode = body.auto_mode
  }
  if (body.notifications) {
    patch.notifications = {}
    for (const key of ["scout_alerts", "pipeline_replies", "weekly_summary"] as const) {
      if (body.notifications[key] !== undefined) {
        if (typeof body.notifications[key] !== "boolean") {
          return NextResponse.json({ error: `${key} must be true or false` }, { status: 400 })
        }
        patch.notifications[key] = body.notifications[key]
      }
    }
  }
  if (body.agents) {
    patch.agents = {}
    for (const [name, setting] of Object.entries(body.agents)) {
      if (!isAgentName(name) || !setting) {
        return NextResponse.json({ error: `Unknown agent ${name}` }, { status: 400 })
      }
      const next: { enabled?: boolean; standing_rule?: string } = {}
      if (setting.enabled !== undefined) {
        if (typeof setting.enabled !== "boolean") {
          return NextResponse.json({ error: "enabled must be true or false" }, { status: 400 })
        }
        next.enabled = setting.enabled
      }
      if (setting.standing_rule !== undefined) {
        if (typeof setting.standing_rule !== "string" || setting.standing_rule.length > 500) {
          return NextResponse.json(
            { error: "Standing rules must be text under 500 characters" },
            { status: 400 },
          )
        }
        next.standing_rule = setting.standing_rule
      }
      patch.agents[name] = next
    }
  }

  const preferences = await getRepository().updatePreferences(patch)
  return NextResponse.json({ preferences })
}
