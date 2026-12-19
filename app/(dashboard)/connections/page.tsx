import { ConnectionsPanel } from "@/components/connections/connections-panel"
import { PageHeader } from "@/components/page-header"
import { connectionSnapshot } from "@/lib/connections"

export const dynamic = "force-dynamic"
export const metadata = { title: "Connections" }

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; connected?: string }>
}) {
  const query = await searchParams
  const notice = query.error
    ? query.error
    : query.connected === "gmail"
      ? "Gmail is connected. Saving a draft still leaves sending to you."
      : null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accounts"
        title="Connections"
        description="Keys stay on this machine. Claude can write. Gmail can hold a draft. Stripe can name the account. Supabase can store a project for later. Sending and charges stay with you."
      />
      <ConnectionsPanel connections={await connectionSnapshot()} notice={notice} />
    </div>
  )
}
