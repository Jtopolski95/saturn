import { PageHeader } from "@/components/page-header"
import { ResultsBrowser } from "@/components/results/results-browser"
import { loadDesk } from "@/lib/desk"

export const dynamic = "force-dynamic"
export const metadata = { title: "Results" }

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string }>
}) {
  const { tool } = await searchParams
  const { results } = await loadDesk()

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trail"
        title="Results"
        description="Agent runs, product drafts, outreach notes, and Producer deliverables, newest first. Open any row to work on it."
      />
      <ResultsBrowser items={results} initialTool={tool ?? "all"} />
    </div>
  )
}
