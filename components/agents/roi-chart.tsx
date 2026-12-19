import { formatMonth, money } from "@/lib/format"
import type { MonthPoint } from "@/lib/ledger"

export function ROIChart({ points }: { points: MonthPoint[] }) {
  if (!points.length) {
    return <p className="text-sm text-muted-foreground">No ledger months yet.</p>
  }
  const max = Math.max(...points.map((point) => Math.abs(point.net)), 1)

  return (
    <div>
      <div className="flex h-44 items-end gap-3" role="img" aria-label="Operating result by month">
        {points.map((point) => {
          const height = Math.max(point.net === 0 ? 2 : 8, (Math.abs(point.net) / max) * 100)
          const negative = point.net < 0
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col justify-end gap-2">
              <div className="flex h-32 items-end">
                <div
                  className={`w-full max-w-20 rounded-t-md ${
                    negative ? "bg-destructive/80" : point.net === 0 ? "bg-border" : "bg-primary"
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <div className="text-xs">
                <div className="text-muted-foreground">{formatMonth(point.month)}</div>
                <div className="font-medium tabular-nums">{money(point.net)}</div>
              </div>
            </div>
          )
        })}
      </div>
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.month}>
            {formatMonth(point.month)} {money(point.net)}
          </li>
        ))}
      </ul>
    </div>
  )
}
