import Link from "next/link"
import { notFound } from "next/navigation"
import { ProductEditor } from "@/components/products/product-editor"
import { getRepository } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = await getRepository().getProduct(id)
  return { title: product?.title ?? "Product" }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = await getRepository().getProduct(id)
  if (!product) notFound()

  return (
    <div className="space-y-6">
      <div>
        <Link href="/products" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Products
        </Link>
        <h1 className="mt-2 font-display text-4xl tracking-tight md:text-5xl">{product.title}</h1>
      </div>
      <ProductEditor product={product} />
    </div>
  )
}
