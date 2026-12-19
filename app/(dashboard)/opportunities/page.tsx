import { OpportunityFeed } from "@/components/opportunities/opportunity-feed"
import { PageHeader } from "@/components/page-header"
import { getRepository } from "@/lib/db"
import { rankByExpectedValue } from "@/lib/scoring"

export const metadata = { title: "Opportunities" }

export default async function OpportunitiesPage() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [opportunities, products] = await Promise.all([
    repo.listOpportunities(profile.id),
    repo.listProducts(profile.id),
  ])
  const ranked = rankByExpectedValue(opportunities)
  const productsByOpportunity = Object.fromEntries(
    [...products]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .filter((product) => product.opportunity_id)
      .map((product) => [
        product.opportunity_id as string,
        { id: product.id, title: product.title },
      ]),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Scout"
        title="Opportunities"
        description="Ranked by expected value. Save, start, or dismiss. On a product idea, Generate Product writes a draft in the studio and does not publish it. Scout still refuses survey sites, microtasks, MLMs, and upfront-payment offers."
      />
      <OpportunityFeed
        initial={ranked}
        revision={ranked.map((row) => `${row.id}:${row.updated_at}:${row.status}`).join("|")}
        productsByOpportunity={productsByOpportunity}
      />
    </div>
  )
}
