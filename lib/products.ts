import type { ChecklistItem, Product } from "@/lib/types"

export function checklistItems(product: Pick<Product, "title" | "platform" | "price" | "launch_checklist">): ChecklistItem[] {
  if (product.launch_checklist && product.launch_checklist.length > 0) {
    return product.launch_checklist
  }
  const title = product.title ?? "this draft"
  const platform = product.platform ?? "the shelf you choose"
  const price = product.price != null ? `$${product.price}` : "the price"
  return [
    {
      id: "example",
      label: `Use the worked example in ${title} on one real task`,
      done: false,
    },
    {
      id: "copy",
      label: "Read the sales copy aloud and cut a sentence you would not say",
      done: false,
    },
    {
      id: "price",
      label: `Decide whether ${price} on ${platform} is the price you will charge`,
      done: false,
    },
    {
      id: "assets",
      label: "Open every file and fix one line that is too vague",
      done: false,
    },
    {
      id: "hold",
      label: "Leave it as a draft. Publishing is a separate decision.",
      done: false,
    },
  ]
}

export function checklistProgress(product: Product): { done: number; total: number } {
  const items = checklistItems(product)
  return {
    done: items.filter((item) => item.done).length,
    total: items.length,
  }
}
