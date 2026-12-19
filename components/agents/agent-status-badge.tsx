import { Badge } from "@/components/ui/badge"

export function AgentStatusBadge({ status }: { status: string | null | undefined }) {
  const value = status ?? "unknown"
  const tone =
    value === "completed"
      ? "border-transparent bg-[#e5f2ea] text-[#1c4d38]"
      : value === "failed"
        ? "border-transparent bg-destructive/10 text-destructive"
        : "border-transparent bg-muted text-muted-foreground"
  return (
    <Badge variant="outline" className={tone}>
      {value}
    </Badge>
  )
}
