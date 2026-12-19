import { Badge } from "@/components/ui/badge"
import { labelize } from "@/lib/format"
import { cn } from "@/lib/utils"

const TONES: Record<string, string> = {
  new: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  saved: "border-transparent bg-[#f3e6cf] text-[#6d4e16]",
  in_progress: "border-transparent bg-[#e4ebf6] text-[#1d3f6e]",
  completed: "border-transparent bg-muted text-muted-foreground",
  dismissed: "border-transparent bg-muted text-muted-foreground",
  draft: "border-transparent bg-[#f3e6cf] text-[#6d4e16]",
  ready: "border-transparent bg-[#e4ebf6] text-[#1d3f6e]",
  published: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  sold: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  lead: "border-transparent bg-muted text-foreground",
  contacted: "border-transparent bg-[#f3e6cf] text-[#6d4e16]",
  replied: "border-transparent bg-[#e4ebf6] text-[#1d3f6e]",
  negotiating: "border-transparent bg-[#efe0d4] text-[#7a3e16]",
  won: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  lost: "border-transparent bg-muted text-muted-foreground",
  queued: "border-transparent bg-muted text-foreground",
  review: "border-transparent bg-[#efe0d4] text-[#7a3e16]",
  delivered: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  completed_run: "border-transparent bg-[#e5f2ea] text-[#1c4d38]",
  failed: "border-transparent bg-destructive/10 text-destructive",
}

export function StatusBadge({
  value,
  className,
}: {
  value: string | null | undefined
  className?: string
}) {
  return (
    <Badge variant="outline" className={cn("capitalize", TONES[value ?? ""] , className)}>
      {labelize(value)}
    </Badge>
  )
}
