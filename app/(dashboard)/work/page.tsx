import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { NewWorkForm } from "@/components/work/new-work-form"
import { getRepository } from "@/lib/db"
import type { WorkStatus } from "@/lib/types"

export const metadata = { title: "Work" }

const ORDER: WorkStatus[] = ["review", "in_progress", "queued", "delivered"]

export default async function WorkPage() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [items, clients] = await Promise.all([
    repo.listWorkItems(profile.id),
    repo.listClients(profile.id),
  ])
  const clientName = new Map(clients.map((client) => [client.id, client.company ?? client.name]))

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Queue"
        title="Work"
        description="Queue a brief and Producer writes a deliverable from that text only. You review it and mark it delivered. Revenue you enter stays on the internal ledger."
      />
      <NewWorkForm clients={clients} />
      {ORDER.map((status) => {
        const rows = items.filter((item) => item.status === status)
        if (!rows.length) return null
        return (
          <section key={status} className="space-y-3">
            <div className="flex items-center gap-2">
              <StatusBadge value={status} />
              <span className="text-xs text-muted-foreground">{rows.length}</span>
            </div>
            <div className="grid gap-3">
              {rows.map((item) => (
                <Link
                  key={item.id}
                  href={`/work/${item.id}`}
                  className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 hover:bg-accent"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-medium">{item.title}</h2>
                    <span className="text-sm text-muted-foreground">
                      {item.client_id ? clientName.get(item.client_id) : "Internal"}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{item.brief}</p>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
