import { NextResponse } from "next/server"
import { getDashboardStats, runSummary } from "@/lib/dashboard"
import { expectedValue } from "@/lib/scoring"

export const dynamic = "force-dynamic"

export async function GET() {
  const stats = await getDashboardStats()
  return NextResponse.json({
    balance: stats.balance,
    active_opportunities: stats.activeCount,
    open_pipeline: stats.openPipeline,
    review_count: stats.reviewCount,
    ledger: stats.ledger,
    agent_returns: stats.agentReturns,
    pipeline_estimate: stats.pipelineEstimate,
    weekly: stats.weekly,
    pipeline: stats.pipeline,
    top_opportunities: stats.topOpportunities.map((row) => ({
      id: row.id,
      title: row.title,
      type: row.type,
      status: row.status,
      estimated_revenue: row.estimated_revenue,
      estimated_hours: row.estimated_hours,
      confidence_score: row.confidence_score,
      score: Number(expectedValue(row).toFixed(2)),
    })),
    monthly: stats.monthly,
    recent_runs: stats.runs.slice(0, 6).map((run) => ({
      id: run.id,
      agent_name: run.agent_name,
      status: run.status,
      created_at: run.created_at,
      summary: runSummary(run),
    })),
  })
}
