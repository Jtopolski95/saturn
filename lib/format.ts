import { expectedValue, type ScoredEstimate } from "@/lib/scoring"
import type { JsonObject } from "@/lib/types"

export function money(value: number): string {
  const fraction = Number.isInteger(value) ? 0 : 2
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  }).format(value)
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso))
}

export function formatMonth(month: string): string {
  const [year, m] = month.split("-")
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(year), Number(m) - 1, 1)))
}

export function formatEv(item: ScoredEstimate): string {
  if (!item.estimated_hours || item.estimated_hours <= 0) return "—"
  return `${money(Math.round(expectedValue(item)))}/hr`
}

export function textField(raw: JsonObject | null, key: string): string | null {
  if (!raw) return null
  const value = raw[key]
  return typeof value === "string" && value.trim() ? value : null
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? "Leverage").trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "L"
}

const TYPE_LABELS: Record<string, string> = {
  gig: "Gig",
  product_idea: "Product idea",
  client_lead: "Client lead",
  arbitrage: "Arbitrage",
  other: "Other",
  new: "New",
  saved: "Saved",
  in_progress: "In progress",
  completed: "Completed",
  dismissed: "Dismissed",
  draft: "Draft",
  ready: "Ready",
  published: "Published",
  sold: "Sold",
  lead: "Lead",
  contacted: "Contacted",
  replied: "Replied",
  negotiating: "Negotiating",
  won: "Won",
  lost: "Lost",
  queued: "Queued",
  review: "Review",
  delivered: "Delivered",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  revenue: "Revenue",
  expense: "Expense",
  email: "Email",
  linkedin: "LinkedIn",
  twitter: "Twitter",
  approved: "Approved",
  sent: "Sent",
}

export function labelize(value: string | null | undefined): string {
  if (!value) return "—"
  return TYPE_LABELS[value] ?? value.replaceAll("_", " ")
}
