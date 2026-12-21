"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { PenLine } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function GenerateProductButton({ opportunityId }: { opportunityId: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function generate() {
    setPending(true)
    toast.message("Saturn is writing the product draft.", {
      description: "On this computer's local brain that takes a few minutes. You can keep working.",
    })
    try {
      const response = await fetch("/api/agents/product-creator/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ opportunity_id: opportunityId }),
      })
      const payload = (await response.json()) as {
        error?: string
        message?: string
        product?: { id: string; title?: string | null }
      }
      if (!response.ok || !payload.product) {
        throw new Error(payload.error || "Could not draft the product")
      }
      toast.success(payload.message || "Draft saved. It is not published.")
      router.push(`/products/${payload.product.id}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not draft the product")
      setPending(false)
    }
  }

  return (
    <Button type="button" className="h-11" onClick={generate} disabled={pending}>
      <PenLine />
      {pending ? "Writing the draft…" : "Generate Product"}
    </Button>
  )
}
