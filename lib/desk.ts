import { AGENT_ROSTER, type AgentName } from "@/lib/agents/roster"
import { getRepository } from "@/lib/db"
import { runSummary } from "@/lib/dashboard"

export interface ToolCard {
  name: AgentName
  title: string
  mission: string
  href: string
  action: string
  lastStatus: string | null
  lastDetail: string | null
  lastAt: string | null
}

export interface DeskResult {
  id: string
  tool: string
  title: string
  detail: string
  href: string
  status: string
  at: string
}

const SURFACES: Record<AgentName, { href: string; action: string }> = {
  scout: { href: "/opportunities", action: "Open opportunities" },
  product_creator: { href: "/products", action: "Open products" },
  outreach: { href: "/pipeline", action: "Open pipeline" },
  producer: { href: "/work", action: "Open work" },
  tracker: { href: "/", action: "Open return" },
  coordinator: { href: "/agents", action: "Open agents" },
}

export async function loadDesk(): Promise<{ tools: ToolCard[]; results: DeskResult[] }> {
  const repo = getRepository()
  const profile = await repo.getPrimaryProfile()
  const [runs, products, messages, work, clients] = await Promise.all([
    repo.listAgentRuns(profile.id),
    repo.listProducts(profile.id),
    repo.listOutreachMessages(profile.id),
    repo.listWorkItems(profile.id),
    repo.listClients(profile.id),
  ])
  const clientName = new Map(clients.map((client) => [client.id, client.company || client.name || "Client"]))

  const results: DeskResult[] = [
    ...runs.map((run) => ({
      id: `run-${run.id}`,
      tool: run.agent_name ?? "agent",
      title: (run.agent_name ?? "Agent").replaceAll("_", " "),
      detail: runSummary(run),
      href: SURFACES[(run.agent_name ?? "") as AgentName]?.href ?? "/agents",
      status: run.status ?? "recorded",
      at: run.created_at,
    })),
    ...products.map((product) => ({
      id: `product-${product.id}`,
      tool: "product_creator",
      title: product.title || "Untitled product",
      detail: product.description || "Draft product",
      href: `/products/${product.id}`,
      status: product.status,
      at: product.created_at,
    })),
    ...messages.map((message) => ({
      id: `message-${message.id}`,
      tool: "outreach",
      title: message.subject || "Outreach draft",
      detail: `${clientName.get(message.client_id) ?? "Client"} · ${(message.body ?? "").slice(0, 180)}`,
      href: "/pipeline",
      status: message.status,
      at: message.created_at,
    })),
    ...work
      .filter((item) => item.deliverable)
      .map((item) => ({
        id: `work-${item.id}`,
        tool: "producer",
        title: item.title || "Work",
        detail: (item.deliverable ?? "").slice(0, 180),
        href: `/work/${item.id}`,
        status: item.status,
        at: item.created_at,
      })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  const tools: ToolCard[] = AGENT_ROSTER.map((agent) => {
    const latest = results.find((result) => result.tool === agent.name)
    return {
      name: agent.name,
      title: agent.title,
      mission: agent.mission,
      href: SURFACES[agent.name].href,
      action: SURFACES[agent.name].action,
      lastStatus: latest?.status ?? null,
      lastDetail: latest?.detail ?? null,
      lastAt: latest?.at ?? null,
    }
  })

  return { tools, results }
}
