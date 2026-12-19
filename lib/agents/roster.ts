import type { AppPreferences } from "@/lib/types"

export const AGENT_NAMES = [
  "scout",
  "product_creator",
  "outreach",
  "producer",
  "tracker",
  "coordinator",
] as const

export type AgentName = (typeof AGENT_NAMES)[number]

export interface AgentRosterEntry {
  name: AgentName
  title: string
  mission: string
  autonomy: string
  trigger: string
  schedule: string
  runsInPhase1: boolean
}

export const AGENT_ROSTER: AgentRosterEntry[] = [
  {
    name: "scout",
    title: "Scout",
    mission: "Find and rank legal, low-capital ways to earn, personalized to your skills.",
    autonomy: "High",
    trigger: "Manual in this phase. Daily 06:00 and 18:00 later.",
    schedule: "Daily at 06:00 and 18:00, user timezone. Scheduler is not started.",
    runsInPhase1: true,
  },
  {
    name: "product_creator",
    title: "Product Creator",
    mission: "Turn a product idea into a draft with sales copy, files, and a price.",
    autonomy: "Medium",
    trigger: "Generate Product on a product idea.",
    schedule: "On demand. The draft stays unpublished.",
    runsInPhase1: false,
  },
  {
    name: "outreach",
    title: "Outreach",
    mission: "Find public prospects and draft one message each. Never send them.",
    autonomy: "Medium",
    trigger: "Run Outreach on the pipeline.",
    schedule: "On demand. A daily batch is not scheduled. Drafts are never sent.",
    runsInPhase1: false,
  },
  {
    name: "producer",
    title: "Producer",
    mission: "Write a deliverable from the brief only. You review it and mark it delivered.",
    autonomy: "Medium-high",
    trigger: "When a work item is created or moved to queued.",
    schedule: "On that queue change. No clock is running.",
    runsInPhase1: false,
  },
  {
    name: "tracker",
    title: "Tracker",
    mission: "Log outcomes and surface return by agent.",
    autonomy: "Full",
    trigger: "Continuous, later.",
    schedule: "Continuous. Not running in this phase.",
    runsInPhase1: false,
  },
  {
    name: "coordinator",
    title: "Coordinator",
    mission: "Prioritize the queue. With auto-mode on, draft one product or one outreach note.",
    autonomy: "High",
    trigger: "Run Coordinator. No schedule is running.",
    schedule: "Manual. A 30-minute clock is not started. Auto-mode still cannot publish, send, or deliver.",
    runsInPhase1: false,
  },
]

export function defaultPreferences(): AppPreferences {
  return {
    auto_mode: false,
    notifications: {
      scout_alerts: true,
      pipeline_replies: true,
      weekly_summary: false,
    },
    agents: Object.fromEntries(
      AGENT_NAMES.map((name) => [
        name,
        { enabled: name === "scout", standing_rule: "" },
      ]),
    ),
  }
}

export function isAgentName(value: string): value is AgentName {
  return (AGENT_NAMES as readonly string[]).includes(value)
}
