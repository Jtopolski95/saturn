import Link from "next/link"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import { getRepository } from "@/lib/db"
import { money } from "@/lib/format"
import { checklistProgress } from "@/lib/products"

export const metadata = { title: "Products" }

export default async function ProductsPage() {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const products = [...(await repo.listProducts(profile.id))].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Products"
        description="Drafts from Product Creator and the pieces already in the studio. Open one to read the assets and complete the publish checklist. Nothing on this page publishes."
      />
      <div className="grid gap-3 md:grid-cols-2">
        {products.map((product) => {
          const progress = checklistProgress(product)
          return (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:bg-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-medium">{product.title}</h2>
                <StatusBadge value={product.status} />
              </div>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                {product.description}
              </p>
              <p className="mt-4 flex items-baseline justify-between gap-3 text-sm">
                <span className="font-display text-3xl">{money(product.price ?? 0)}</span>
                <span className="text-right text-muted-foreground">
                  {product.platform}
                  <span className="mt-1 block text-xs">
                    Checklist {progress.done}/{progress.total}
                  </span>
                </span>
              </p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
