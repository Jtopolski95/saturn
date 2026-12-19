import Link from "next/link"
import { notFound } from "next/navigation"
import { StatusBadge } from "@/components/status-badge"
import { WorkActions } from "@/components/work/work-actions"
import { getRepository } from "@/lib/db"
import { formatDate } from "@/lib/format"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const item = await getRepository().getWorkItem(id)
  return { title: item?.title ?? "Work" }
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const repo = getRepository()
  const item = await repo.getWorkItem(id)
  if (!item) notFound()
  const clients = await repo.listClients(item.user_id)
  const client = clients.find((row) => row.id === item.client_id)

  return (
    <div className="space-y-6">
      <div>
        <Link href="/work" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Work
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl tracking-tight md:text-5xl">{item.title}</h1>
          <StatusBadge value={item.status} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {client ? `${client.name} · ${client.company}` : "No client"} · {formatDate(item.created_at)}
        </p>
      </div>
      <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Brief</h2>
        <p className="mt-2 text-sm leading-7 whitespace-pre-wrap">{item.brief}</p>
      </section>
      <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Deliverable</h2>
        <p className="mt-2 text-sm leading-7 whitespace-pre-wrap">
          {item.deliverable ?? "Not written yet."}
        </p>
      </section>
      <section className="rounded-xl bg-muted/60 p-5">
        <h2 className="text-sm font-medium">Notes</h2>
        <p className="mt-2 text-sm leading-7 whitespace-pre-wrap">{item.agent_notes}</p>
      </section>
      <WorkActions item={item} />
    </div>
  )
}
