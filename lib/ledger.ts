import type { Transaction, TransactionType } from "@/lib/types"

export function signedAmount(type: TransactionType | null, amount: number | null): number {
  const value = Math.abs(amount ?? 0)
  if (type === "withdrawal" || type === "expense") return -value
  return value
}

export function ledgerBalance(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, tx) => sum + signedAmount(tx.type, tx.amount),
    0,
  )
}

/** Revenue minus expenses. Deposits and withdrawals are capital movements, not return. */
export function operatingAmount(type: TransactionType | null, amount: number | null): number {
  const value = Math.abs(amount ?? 0)
  if (type === "revenue") return value
  if (type === "expense") return -value
  return 0
}

export interface MonthPoint {
  month: string
  net: number
}

export function monthlyOperatingNet(transactions: Transaction[]): MonthPoint[] {
  const totals = new Map<string, number>()
  for (const tx of transactions) {
    const month = tx.created_at.slice(0, 7)
    totals.set(month, (totals.get(month) ?? 0) + operatingAmount(tx.type, tx.amount))
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, net]) => ({ month, net }))
}
