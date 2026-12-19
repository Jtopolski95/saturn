import { expectedValue } from "@/lib/scoring"
import type {
  AgentRun,
  Client,
  Opportunity,
  Transaction,
  WorkItem,
} from "@/lib/types"

export const AGENT_TYPES = [
  "scout",
  "product_creator",
  "outreach",
  "producer",
  "tracker",
  "coordinator",
] as const

export type AgentTypeName = (typeof AGENT_TYPES)[number]

export interface AgentReturn {
  agent: AgentTypeName | "unattributed"
  revenue: number
  expenses: number
  net: number
  runs: number
}

export interface LedgerPicture {
  balance: number
  deposits: number
  withdrawals: number
  revenue: number
  expenses: number
  operatingNet: number
}

export function pictureOf(transactions: Transaction[]): LedgerPicture {
  let deposits = 0
  let withdrawals = 0
  let revenue = 0
  let expenses = 0
  for (const tx of transactions) {
    const amount = Math.abs(tx.amount ?? 0)
    if (tx.type === "deposit") deposits += amount
    else if (tx.type === "withdrawal") withdrawals += amount
    else if (tx.type === "revenue") revenue += amount
    else if (tx.type === "expense") expenses += amount
  }
  return {
    balance: deposits - withdrawals + revenue - expenses,
    deposits,
    withdrawals,
    revenue,
    expenses,
    operatingNet: revenue - expenses,
  }
}

export function attributeTransaction(
  tx: Transaction,
  workIds: Set<string>,
  productIds: Set<string>,
  opportunityIds: Set<string>,
  clientIds: Set<string>,
): AgentTypeName | "unattributed" | null {
  if (tx.type !== "revenue" && tx.type !== "expense") return null
  const related = tx.related_id
  if (!related) return "unattributed"
  if (workIds.has(related)) return "producer"
  if (productIds.has(related)) return "product_creator"
  if (opportunityIds.has(related)) return "scout"
  if (clientIds.has(related)) return "outreach"
  return "unattributed"
}

export function returnsByAgent(input: {
  transactions: Transaction[]
  runs: AgentRun[]
  workIds: Set<string>
  productIds: Set<string>
  opportunityIds: Set<string>
  clientIds: Set<string>
}): AgentReturn[] {
  const rows = new Map<AgentReturn["agent"], AgentReturn>()
  for (const agent of [...AGENT_TYPES, "unattributed" as const]) {
    rows.set(agent, { agent, revenue: 0, expenses: 0, net: 0, runs: 0 })
  }
  for (const tx of input.transactions) {
    const agent = attributeTransaction(
      tx,
      input.workIds,
      input.productIds,
      input.opportunityIds,
      input.clientIds,
    )
    if (!agent) continue
    const row = rows.get(agent)
    if (!row) continue
    const amount = Math.abs(tx.amount ?? 0)
    if (tx.type === "revenue") row.revenue += amount
    if (tx.type === "expense") row.expenses += amount
    row.net = row.revenue - row.expenses
  }
  for (const run of input.runs) {
    const name = run.agent_name
    if (!name || !rows.has(name as AgentTypeName)) continue
    const row = rows.get(name as AgentTypeName)
    if (row) row.runs += 1
  }
  return [...rows.values()]
}

export function weekWindow(now: Date): { start: Date; end: Date; label: string } {
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const day = utc.getUTCDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  const start = new Date(utc)
  start.setUTCDate(utc.getUTCDate() + mondayOffset)
  const end = new Date(start)
  end.setUTCDate(start.getUTCDate() + 7)
  const label = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(start)
  return { start, end, label }
}

function inWeek(iso: string, start: Date, end: Date): boolean {
  const time = new Date(iso).getTime()
  return time >= start.getTime() && time < end.getTime()
}

export function weeklySummaryText(input: {
  now: Date
  transactions: Transaction[]
  runs: AgentRun[]
  clients: Client[]
  opportunities: Opportunity[]
  work: WorkItem[]
  topTitle: string | null
  topScore: number | null
}): string {
  const { start, end, label } = weekWindow(input.now)
  let revenue = 0
  let expenses = 0
  for (const tx of input.transactions) {
    if (!inWeek(tx.created_at, start, end)) continue
    const amount = Math.abs(tx.amount ?? 0)
    if (tx.type === "revenue") revenue += amount
    if (tx.type === "expense") expenses += amount
  }
  const runs = input.runs.filter((run) => inWeek(run.created_at, start, end))
  const byAgent = new Map<string, number>()
  for (const run of runs) {
    const name = run.agent_name ?? "agent"
    byAgent.set(name, (byAgent.get(name) ?? 0) + 1)
  }
  const runLine = byAgent.size
    ? [...byAgent.entries()].map(([name, count]) => `${name.replaceAll("_", " ")} ${count}`).join(", ")
    : "no agent runs"
  const openPipeline = input.clients.filter(
    (client) => client.status !== "won" && client.status !== "lost",
  ).length
  const review = input.work.filter((item) => item.status === "review").length
  const active = input.opportunities.filter(
    (row) => row.status === "new" || row.status === "saved" || row.status === "in_progress",
  ).length
  const top = input.topTitle
    ? `${input.topTitle} at $${Math.round(input.topScore ?? 0)}/hr expected`
    : "no open opportunity"
  return `Week of ${label}. Internal ledger only: revenue $${revenue}, expenses $${expenses}. Open pipeline ${openPipeline}. Active opportunities ${active}. Work waiting on review ${review}. Top of the queue: ${top}. Runs this week: ${runLine}. No schedule fired.`
}

export function pipelineEstimate(opportunities: Opportunity[]): number {
  return opportunities
    .filter((row) => row.status === "new" || row.status === "saved" || row.status === "in_progress")
    .reduce((sum, row) => sum + (row.estimated_revenue ?? 0), 0)
}

export { expectedValue }
