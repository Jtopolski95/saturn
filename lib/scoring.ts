export interface ScoredEstimate {
  estimated_revenue: number | null
  estimated_hours: number | null
  confidence_score: number | null
}

/** (estimated_revenue / estimated_hours) × confidence. Hours must be positive. */
export function expectedValue(item: ScoredEstimate): number {
  const revenue = item.estimated_revenue ?? 0
  const hours = item.estimated_hours ?? 0
  const confidence = item.confidence_score ?? 0
  if (hours <= 0 || revenue < 0 || confidence < 0) return 0
  return (revenue / hours) * confidence
}

export function rankByExpectedValue<T extends ScoredEstimate>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const delta = expectedValue(b) - expectedValue(a)
    if (Math.abs(delta) > 1e-9) return delta
    const confidence = (b.confidence_score ?? 0) - (a.confidence_score ?? 0)
    if (confidence !== 0) return confidence
    return (b.estimated_revenue ?? 0) - (a.estimated_revenue ?? 0)
  })
}
