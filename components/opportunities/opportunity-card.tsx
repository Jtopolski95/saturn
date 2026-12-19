"use client"

import Link from "next/link"
import { GenerateProductButton } from "@/components/products/generate-product-button"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatDate, formatEv, money, textField } from "@/lib/format"
import { expectedValue } from "@/lib/scoring"
import type { Opportunity, OpportunityStatus } from "@/lib/types"

const ACTIONS: { status: OpportunityStatus; label: string }[] = [
  { status: "saved", label: "Save" },
  { status: "in_progress", label: "Start" },
  { status: "dismissed", label: "Dismiss" },
]

export function OpportunityCard({
  opportunity,
  product,
  pending = false,
  compact = false,
  onStatus,
}: {
  opportunity: Opportunity
  product?: { id: string; title: string | null } | null
  pending?: boolean
  compact?: boolean
  onStatus?: (status: OpportunityStatus) => void
}) {
  const action = textField(opportunity.raw_data, "action_plan")
  const source = textField(opportunity.raw_data, "source_label")
  const score = expectedValue(opportunity)
  const muted = opportunity.status === "dismissed" || opportunity.status === "completed"

  return (
    <article
      id={`opportunity-${opportunity.id}`}
      data-score={score.toFixed(2)}
      className={`rounded-xl bg-card p-4 ring-1 ring-foreground/10 ${muted ? "opacity-70" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={opportunity.type} />
          <StatusBadge value={opportunity.status} />
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <p className="cursor-help font-display text-3xl leading-none tracking-tight">
              {formatEv(opportunity)}
            </p>
          </TooltipTrigger>
          <TooltipContent>
            ({money(opportunity.estimated_revenue ?? 0)} / {opportunity.estimated_hours ?? 0}h) ×{" "}
            {opportunity.confidence_score ?? 0} = {money(Math.round(score))}/hr
          </TooltipContent>
        </Tooltip>
      </div>
      <h2 className="mt-3 text-lg font-medium tracking-tight">{opportunity.title}</h2>
      {opportunity.description ? (
        <p className={`mt-2 text-sm leading-6 text-muted-foreground ${compact ? "line-clamp-2" : ""}`}>
          {opportunity.description}
        </p>
      ) : null}
      <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <div>Revenue {money(opportunity.estimated_revenue ?? 0)}</div>
        <div>{opportunity.estimated_hours ?? 0}h</div>
        <div>Capital {money(opportunity.capital_required ?? 0)}</div>
        <div>Confidence {opportunity.confidence_score ?? 0}</div>
        <div>{formatDate(opportunity.created_at)}</div>
      </dl>
      {!compact && action ? (
        <p className="mt-3 text-sm leading-6">
          <span className="font-medium">Next: </span>
          {action}
        </p>
      ) : null}
      {!compact && source ? <p className="mt-2 text-xs text-muted-foreground">{source}</p> : null}
      {!compact && opportunity.source_url ? (
        <a
          href={opportunity.source_url}
          className="mt-1 inline-block text-xs underline-offset-4 hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {opportunity.source_url.replace(/^https?:\/\//, "")}
        </a>
      ) : null}
      {product ? (
        <p className="mt-3 text-sm">
          <Link href={`/products/${product.id}`} className="underline-offset-4 hover:underline">
            Studio: {product.title}
          </Link>
        </p>
      ) : null}
      {!compact && opportunity.type === "product_idea" ? (
        <div className="mt-4">
          <GenerateProductButton opportunityId={opportunity.id} />
        </div>
      ) : null}
      {onStatus ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {ACTIONS.map((item) => (
            <Button
              key={item.status}
              type="button"
              variant={opportunity.status === item.status ? "default" : "outline"}
              className="h-11"
              disabled={pending || opportunity.status === item.status}
              aria-pressed={opportunity.status === item.status}
              onClick={() => onStatus(item.status)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : null}
    </article>
  )
}
