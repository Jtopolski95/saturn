"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { AGENT_ROSTER, type AgentRosterEntry } from "@/lib/agents/roster"
import { AgentStatusBadge } from "@/components/agents/agent-status-badge"
import { RunCoordinatorButton } from "@/components/agents/run-coordinator-button"
import { RunScoutButton } from "@/components/opportunities/run-scout-button"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { formatDate } from "@/lib/format"
import type { AgentRun, AppPreferences } from "@/lib/types"

export function AgentBoard({
  preferences,
  runs,
}: {
  preferences: AppPreferences
  runs: AgentRun[]
}) {
  const router = useRouter()
  const [agents, setAgents] = useState(preferences.agents)
  const [pending, setPending] = useState(false)

  function patchAgent(name: string, patch: { enabled?: boolean; standing_rule?: string }) {
    setAgents((current) => ({
      ...current,
      [name]: {
        enabled: patch.enabled ?? current[name]?.enabled ?? false,
        standing_rule: patch.standing_rule ?? current[name]?.standing_rule ?? "",
      },
    }))
  }

  async function save() {
    setPending(true)
    try {
      const response = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ agents }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not save")
      toast.success("Agent settings saved")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save")
    } finally {
      setPending(false)
    }
  }

  const history = [...runs].sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <div className="space-y-8">
      <div className="grid gap-3 lg:grid-cols-2">
        {AGENT_ROSTER.map((agent) => (
          <AgentCard
            key={agent.name}
            agent={agent}
            enabled={agents[agent.name]?.enabled ?? false}
            rule={agents[agent.name]?.standing_rule ?? ""}
            autoMode={preferences.auto_mode}
            onEnabled={(enabled) => patchAgent(agent.name, { enabled })}
            onRule={(standing_rule) => patchAgent(agent.name, { standing_rule })}
          />
        ))}
      </div>
      <Button type="button" className="h-11" onClick={save} disabled={pending}>
        {pending ? "Saving…" : "Save toggles and rules"}
      </Button>
      <section>
        <h2 className="font-display text-3xl tracking-tight">Run history</h2>
        <ul className="mt-4 divide-y rounded-xl bg-card ring-1 ring-foreground/10">
          {history.map((run) => (
            <li key={run.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium capitalize">
                    {(run.agent_name ?? "agent").replaceAll("_", " ")}
                  </span>
                  <AgentStatusBadge status={run.status} />
                </div>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {typeof run.output?.summary === "string" ? run.output.summary : "Recorded."}
                </p>
              </div>
              <time className="text-xs text-muted-foreground" dateTime={run.created_at}>
                {formatDate(run.created_at)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function AgentCard({
  agent,
  enabled,
  rule,
  autoMode,
  onEnabled,
  onRule,
}: {
  agent: AgentRosterEntry
  enabled: boolean
  rule: string
  autoMode: boolean
  onEnabled: (enabled: boolean) => void
  onRule: (rule: string) => void
}) {
  return (
    <article className="flex flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium">{agent.title}</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{agent.mission}</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="sr-only">Enable {agent.title} for a later schedule</span>
          <Switch checked={enabled} onCheckedChange={onEnabled} />
        </label>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">Autonomy</dt>
          <dd>{agent.autonomy}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Trigger</dt>
          <dd>{agent.trigger}</dd>
        </div>
      </dl>
      <p className="text-xs leading-5 text-muted-foreground">{agent.schedule}</p>
      {agent.runsInPhase1 ? (
        <div className="flex flex-wrap items-center gap-3">
          <RunScoutButton label="Run Scout Now" />
          <span className="text-xs text-muted-foreground">Manual run. The daily schedule is off.</span>
        </div>
      ) : agent.name === "product_creator" ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Use Generate Product on a product idea. The draft stays unpublished, and you complete the checklist.
        </p>
      ) : agent.name === "outreach" ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Use Run Outreach on the pipeline. Approve a draft, then mark it sent after you deliver it. The desk does not send.
        </p>
      ) : agent.name === "producer" ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Queue a brief on Work. Producer writes the deliverable and stops at review. You mark it delivered.
        </p>
      ) : agent.name === "coordinator" ? (
        <div className="space-y-3">
          <RunCoordinatorButton autoMode={autoMode} />
          <p className="text-xs leading-5 text-muted-foreground">
            Auto-mode may draft one product or one outreach note. It cannot publish, send, or deliver. No clock is running.
          </p>
        </div>
      ) : (
        <p className="text-xs leading-5 text-muted-foreground">
          Toggle and notes are saved. This agent does not run yet.
        </p>
      )}
      <Textarea
        value={rule}
        onChange={(event) => onRule(event.target.value)}
        placeholder="Standing rule for drafting. Publish, send, and deliver stay with you."
        className="min-h-20"
      />
    </article>
  )
}
