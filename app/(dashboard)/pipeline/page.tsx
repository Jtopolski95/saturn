import { PageHeader } from "@/components/page-header"
import { OutreachControls } from "@/components/pipeline/outreach-controls"
import { PipelineBoard } from "@/components/pipeline/pipeline-board"
import { getRepository } from "@/lib/db"

export const metadata = { title: "Pipeline" }

export default async function PipelinePage() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [clients, messages] = await Promise.all([
    repo.listClients(profile.id),
    repo.listOutreachMessages(profile.id),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clients"
        title="Pipeline"
        description="Lead, contacted, replied, negotiating, won, lost. Run Outreach writes a draft for each new prospect. Approve it here, then mark it sent only after you deliver it yourself."
        action={<OutreachControls />}
      />
      <p className="text-xs text-muted-foreground md:hidden">Swipe sideways for the rest of the columns.</p>
      <PipelineBoard
        clients={clients}
        messages={messages}
        revision={[
          ...clients.map((client) => `${client.id}:${client.status}`),
          ...messages.map((message) => `${message.id}:${message.status}:${message.sent_at ?? ""}`),
        ].join("|")}
      />
    </div>
  )
}
