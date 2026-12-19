import { getRepository } from "@/lib/db"
import { textField } from "@/lib/format"
import { ledgerBalance, monthlyOperatingNet, type MonthPoint } from "@/lib/ledger"
import { pictureOf, pipelineEstimate, returnsByAgent, weeklySummaryText, type AgentReturn, type LedgerPicture } from "@/lib/roi"
import { expectedValue, rankByExpectedValue } from "@/lib/scoring"
import type {
  AgentRun,
  ClientStatus,
  Opportunity,
  Profile,
  Transaction,
  WorkItem,
} from "@/lib/types"

const PIPELINE_ORDER: ClientStatus[] = [
  "lead",
  "contacted",
  "replied",
  "negotiating",
  "won",
  "lost",
]

export interface DashboardStats {
  profile: Profile
  balance: number
  opportunities: Opportunity[]
  topOpportunities: Opportunity[]
  activeCount: number
  pipeline: { status: ClientStatus; count: number }[]
  openPipeline: number
  monthly: MonthPoint[]
  transactions: Transaction[]
  runs: AgentRun[]
  reviewCount: number
  work: WorkItem[]
  ledger: LedgerPicture
  agentReturns: AgentReturn[]
  pipelineEstimate: number
  weekly: string
}

export function runSummary(run: AgentRun): string {
  const summary = textField(run.output, "summary")
  if (summary) return summary
  return run.status ?? "Run recorded"
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [opportunities, clients, transactions, runs, work, products] = await Promise.all([
    repo.listOpportunities(profile.id),
    repo.listClients(profile.id),
    repo.listTransactions(profile.id),
    repo.listAgentRuns(profile.id),
    repo.listWorkItems(profile.id),
    repo.listProducts(profile.id),
  ])

  const active = opportunities.filter(
    (row) => row.status === "new" || row.status === "saved" || row.status === "in_progress",
  )
  const pipeline = PIPELINE_ORDER.map((status) => ({
    status,
    count: clients.filter((client) => client.status === status).length,
  }))

  const sortedTx = [...transactions].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )
  const sortedRuns = [...runs].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const top = rankByExpectedValue(active)[0]

  return {
    profile,
    balance: ledgerBalance(transactions),
    opportunities: rankByExpectedValue(opportunities),
    topOpportunities: rankByExpectedValue(active).slice(0, 4),
    activeCount: active.length,
    pipeline,
    openPipeline: clients.filter(
      (client) => client.status !== "won" && client.status !== "lost",
    ).length,
    monthly: monthlyOperatingNet(transactions),
    transactions: sortedTx,
    runs: sortedRuns,
    reviewCount: work.filter((item) => item.status === "review").length,
    work,
    ledger: pictureOf(transactions),
    agentReturns: returnsByAgent({
      transactions,
      runs,
      workIds: new Set(work.map((item) => item.id)),
      productIds: new Set(products.map((item) => item.id)),
      opportunityIds: new Set(opportunities.map((item) => item.id)),
      clientIds: new Set(clients.map((item) => item.id)),
    }),
    pipelineEstimate: pipelineEstimate(opportunities),
    weekly: weeklySummaryText({
      now: new Date(),
      transactions,
      runs,
      clients,
      opportunities,
      work,
      topTitle: top?.title ?? null,
      topScore: top ? expectedValue(top) : null,
    }),
  }
}
