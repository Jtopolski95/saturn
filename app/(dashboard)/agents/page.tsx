import { AgentBoard } from "@/components/agents/agent-board"
import { PageHeader } from "@/components/page-header"
import { getRepository } from "@/lib/db"

export const metadata = { title: "Agents" }

export default async function AgentsPage() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [preferences, runs] = await Promise.all([
    repo.getPreferences(),
    repo.listAgentRuns(profile.id),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Swarm"
        title="Agents"
        description="Scout, Product Creator, and Outreach draft when you ask. Producer writes from a queued brief and stops for review. Coordinator prioritizes the queue and, with auto-mode on, may draft one product or one note. Nothing here publishes, sends, or delivers. No schedules are running."
      />
      <AgentBoard preferences={preferences} runs={runs} />
    </div>
  )
}
