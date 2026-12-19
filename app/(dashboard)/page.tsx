import Link from "next/link"
import { AgentStatusBadge } from "@/components/agents/agent-status-badge"
import { ROIChart } from "@/components/agents/roi-chart"
import { OpportunityCard } from "@/components/opportunities/opportunity-card"
import { PageHeader } from "@/components/page-header"
import { StatusBadge } from "@/components/status-badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getDashboardStats, runSummary } from "@/lib/dashboard"
import { formatDate, labelize, money } from "@/lib/format"
import type { AgentReturn } from "@/lib/roi"
import { signedAmount } from "@/lib/ledger"

export const metadata = { title: "Dashboard" }

export default async function DashboardPage() {
  const stats = await getDashboardStats()
  const recent = stats.runs.slice(0, 5)

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dashboard"
        title={money(stats.balance)}
        description="Available capital. Deposits, withdrawals, revenue, and expenses. No money moves outside this ledger."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/opportunities" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Active opportunities</p>
          <p className="mt-1 font-display text-4xl">{stats.activeCount}</p>
        </Link>
        <Link href="/pipeline" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Open pipeline</p>
          <p className="mt-1 font-display text-4xl">{stats.openPipeline}</p>
        </Link>
        <Link href="/work" className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Waiting on review</p>
          <p className="mt-1 font-display text-4xl">{stats.reviewCount}</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-display text-3xl tracking-tight">Top opportunities</h2>
            <Link href="/opportunities" className="text-sm underline-offset-4 hover:underline">
              Full feed
            </Link>
          </div>
          <div className="grid gap-3">
            {stats.topOpportunities.map((opportunity) => (
              <OpportunityCard key={opportunity.id} opportunity={opportunity} compact />
            ))}
          </div>
        </section>
        <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 lg:col-span-2">
          <h2 className="font-display text-3xl tracking-tight">Pipeline</h2>
          <ul className="mt-4 space-y-2">
            {stats.pipeline.map((column) => (
              <li key={column.status} className="flex items-center justify-between gap-3 text-sm">
                <StatusBadge value={column.status} />
                <span className="tabular-nums">{column.count}</span>
              </li>
            ))}
          </ul>
          <Link href="/pipeline" className="mt-4 inline-block text-sm underline-offset-4 hover:underline">
            Open the board
          </Link>
        </section>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-3xl tracking-tight">Return</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{stats.weekly}</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <figure className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <figcaption className="text-xs text-muted-foreground">Available capital</figcaption>
            <p className="mt-1 font-display text-3xl">{money(stats.ledger.balance)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              In {money(stats.ledger.deposits)} · out {money(stats.ledger.withdrawals)}
            </p>
          </figure>
          <figure className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <figcaption className="text-xs text-muted-foreground">Revenue</figcaption>
            <p className="mt-1 font-display text-3xl">{money(stats.ledger.revenue)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Expenses {money(stats.ledger.expenses)} · net {money(stats.ledger.operatingNet)}
            </p>
          </figure>
          <figure className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <figcaption className="text-xs text-muted-foreground">Open pipeline</figcaption>
            <p className="mt-1 font-display text-3xl">{stats.openPipeline}</p>
            <p className="mt-1 text-xs text-muted-foreground">Clients not won or lost</p>
          </figure>
          <figure className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <figcaption className="text-xs text-muted-foreground">Pipeline estimate</figcaption>
            <p className="mt-1 font-display text-3xl">{money(stats.pipelineEstimate)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Sum of active opportunity estimates, not cash</p>
          </figure>
        </div>
        <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right">Runs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.agentReturns.map((row) => (
                <ReturnRow key={row.agent} row={row} />
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:p-6">
        <h2 className="font-display text-3xl tracking-tight">Operating result</h2>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Revenue minus expenses by month. Deposits and withdrawals stay in the balance above and are left out of this chart.
        </p>
        <div className="mt-4">
          <ROIChart points={stats.monthly} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-3xl tracking-tight">Ledger</h2>
        <div className="mt-4 overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.transactions.map((tx) => {
                const amount = signedAmount(tx.type, tx.amount)
                return (
                  <TableRow key={tx.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(tx.created_at)}</TableCell>
                    <TableCell>{labelize(tx.type)}</TableCell>
                    <TableCell>{tx.description}</TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${amount < 0 ? "text-destructive" : "text-primary"}`}
                    >
                      {money(amount)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-3xl tracking-tight">Recent agent activity</h2>
          <Link href="/agents" className="text-sm underline-offset-4 hover:underline">
            All runs
          </Link>
        </div>
        <ul className="mt-4 divide-y rounded-xl bg-card ring-1 ring-foreground/10">
          {recent.map((run) => (
            <li key={run.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium capitalize">
                    {(run.agent_name ?? "agent").replaceAll("_", " ")}
                  </span>
                  <AgentStatusBadge status={run.status} />
                </div>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{runSummary(run)}</p>
              </div>
              <time className="text-xs text-muted-foreground" dateTime={run.created_at}>
                {formatDate(run.created_at)}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ReturnRow({ row }: { row: AgentReturn }) {
  const label = row.agent === "unattributed" ? "Unattributed" : row.agent.replaceAll("_", " ")
  return (
    <TableRow>
      <TableCell className="capitalize">{label}</TableCell>
      <TableCell className="text-right tabular-nums">{money(row.revenue)}</TableCell>
      <TableCell className="text-right tabular-nums">{money(row.expenses)}</TableCell>
      <TableCell className="text-right tabular-nums">{money(row.net)}</TableCell>
      <TableCell className="text-right tabular-nums">{row.runs}</TableCell>
    </TableRow>
  )
}
