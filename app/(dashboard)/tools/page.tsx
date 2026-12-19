import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { loadDesk } from "@/lib/desk"
import { formatDate } from "@/lib/format"

export const dynamic = "force-dynamic"
export const metadata = { title: "Tools" }

export default async function ToolsPage() {
  const { tools } = await loadDesk()

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Desk"
        title="Tools"
        description="Each tool keeps its own surface. The latest result sits on the card. Open Results for the full trail. Connections hold Claude, Gmail, Stripe, and Supabase."
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {tools.map((tool) => (
          <article key={tool.name} className="flex flex-col rounded-xl bg-card p-5 ring-1 ring-foreground/10">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-medium">{tool.title}</h2>
              {tool.lastStatus ? <StatusBadge value={tool.lastStatus} /> : null}
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{tool.mission}</p>
            <p className="mt-3 line-clamp-3 text-sm leading-6">
              {tool.lastDetail ?? "No result yet."}
            </p>
            {tool.lastAt ? (
              <p className="mt-2 text-xs text-muted-foreground">{formatDate(tool.lastAt)}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
              <Link href={tool.href} className="underline-offset-4 hover:underline">
                {tool.action}
              </Link>
              <Link href={`/results?tool=${tool.name}`} className="underline-offset-4 hover:underline">
                Results
              </Link>
            </div>
          </article>
        ))}
        <article className="flex flex-col rounded-xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="text-lg font-medium">Connections</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Claude writes when a key is saved. Gmail holds drafts you still send. Stripe identifies the account. Supabase stores credentials for the later database.
          </p>
          <Link href="/connections" className="mt-4 text-sm underline-offset-4 hover:underline">
            Open connections
          </Link>
        </article>
      </div>
    </div>
  )
}
