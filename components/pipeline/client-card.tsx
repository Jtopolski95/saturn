import type { Client } from "@/lib/types"

export function ClientCard({ client }: { client: Client }) {
  return (
    <div className="text-left">
      <p className="font-medium">{client.name}</p>
      <p className="text-sm text-muted-foreground">{client.company}</p>
      {client.email ? (
        <p className="mt-2 truncate text-xs text-muted-foreground">{client.email}</p>
      ) : null}
    </div>
  )
}
