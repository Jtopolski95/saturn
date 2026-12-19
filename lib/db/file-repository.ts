import { randomUUID } from "node:crypto"
import { promises as fs } from "node:fs"
import path from "node:path"
import { defaultPreferences } from "@/lib/agents/roster"
import { createSeed } from "@/lib/db/seed"
import type {
  LeverageRepository,
  OutreachInsert,
  PreferencesPatch,
  ProfilePatch,
  TransactionInsert,
  WorkInsert,
  WorkProducerPatch,
} from "@/lib/db/repository"
import type {
  AgentRun,
  AgentRunDraft,
  ChecklistItem,
  Client,
  ClientStatus,
  DatabaseSnapshot,
  Opportunity,
  OpportunityDraft,
  OpportunityStatus,
  OutreachMessage,
  Product,
  ProductDraft,
  Transaction,
  WorkItem,
} from "@/lib/types"

const DB_PATH = path.join(process.cwd(), "data", "db.json")

function clone<T>(value: T): T {
  return structuredClone(value)
}

function hydratePreferences(value: DatabaseSnapshot["preferences"] | undefined) {
  const base = defaultPreferences()
  if (!value) return base
  return {
    ...base,
    ...value,
    auto_mode: value.auto_mode ?? false,
    notifications: { ...base.notifications, ...value.notifications },
    agents: { ...base.agents, ...value.agents },
  }
}

/**
 * JSON file store. Tables match the spec schema so a SQL repository can
 * replace this class without changing routes or pages.
 */
export class FileRepository implements LeverageRepository {
  private queue: Promise<void> = Promise.resolve()
  private cache: DatabaseSnapshot | null = null

  private lock<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task)
    this.queue = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  private async load(): Promise<DatabaseSnapshot> {
    if (this.cache) return this.cache
    try {
      const raw = await fs.readFile(DB_PATH, "utf8")
      const parsed = JSON.parse(raw) as DatabaseSnapshot
      if (!parsed.profiles?.length) {
        throw new Error("Leverage store has no profile")
      }
      parsed.preferences = hydratePreferences(parsed.preferences)
      this.cache = parsed
      return parsed
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
      this.cache = createSeed()
      await this.persist()
      return this.cache
    }
  }

  private async persist(): Promise<void> {
    if (!this.cache) return
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true })
    const temporary = `${DB_PATH}.tmp`
    await fs.writeFile(temporary, JSON.stringify(this.cache, null, 2))
    await fs.rename(temporary, DB_PATH)
  }

  async snapshot(): Promise<DatabaseSnapshot> {
    return this.lock(async () => clone(await this.load()))
  }

  async getPrimaryProfile() {
    return this.lock(async () => {
      const db = await this.load()
      const profile = db.profiles[0]
      if (!profile) throw new Error("Leverage store has no profile")
      return clone(profile)
    })
  }

  async updateProfile(id: string, patch: ProfilePatch) {
    return this.lock(async () => {
      const db = await this.load()
      const profile = db.profiles.find((row) => row.id === id)
      if (!profile) throw new Error("Profile not found")
      if (patch.full_name !== undefined) profile.full_name = patch.full_name
      if (patch.skills) profile.skills = patch.skills
      if (patch.target_niches) profile.target_niches = patch.target_niches
      await this.persist()
      return clone(profile)
    })
  }

  async listOpportunities(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.opportunities.filter((row) => row.user_id === userId))
    })
  }

  async insertOpportunities(rows: OpportunityDraft[]) {
    return this.lock(async () => {
      const db = await this.load()
      const now = new Date()
      const created: Opportunity[] = rows.map((row, index) => {
        const stamp = new Date(now.getTime() + index).toISOString()
        return {
          id: randomUUID(),
          user_id: row.user_id,
          title: row.title,
          description: row.description,
          source_url: row.source_url,
          type: row.type,
          estimated_revenue: row.estimated_revenue,
          estimated_hours: row.estimated_hours,
          capital_required: row.capital_required,
          confidence_score: row.confidence_score,
          status: row.status ?? "new",
          raw_data: row.raw_data,
          created_at: stamp,
          updated_at: stamp,
        }
      })
      db.opportunities.push(...created)
      await this.persist()
      return clone(created)
    })
  }

  async updateOpportunity(id: string, patch: { status: OpportunityStatus }) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.opportunities.find((item) => item.id === id)
      if (!row) return null
      row.status = patch.status
      row.updated_at = new Date().toISOString()
      await this.persist()
      return clone(row)
    })
  }

  async listProducts(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.products.filter((row) => row.user_id === userId))
    })
  }

  async getProduct(id: string) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.products.find((item) => item.id === id)
      return row ? clone(row) : null
    })
  }

  async insertProduct(draft: ProductDraft): Promise<Product> {
    return this.lock(async () => {
      const db = await this.load()
      const created: Product = {
        id: randomUUID(),
        user_id: draft.user_id,
        opportunity_id: draft.opportunity_id,
        title: draft.title,
        description: draft.description,
        sales_copy: draft.sales_copy,
        price: draft.price,
        files: draft.files,
        launch_checklist: draft.launch_checklist.map((item) => ({
          id: item.id,
          label: item.label,
          done: false,
        })),
        status: "draft",
        platform: draft.platform,
        created_at: new Date().toISOString(),
      }
      db.products.push(created)
      await this.persist()
      return clone(created)
    })
  }

  async updateProductChecklist(id: string, items: ChecklistItem[]): Promise<Product | null> {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.products.find((item) => item.id === id)
      if (!row) return null
      row.launch_checklist = items.map((item) => ({
        id: item.id,
        label: item.label,
        done: item.done,
      }))
      await this.persist()
      return clone(row)
    })
  }

  async listClients(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.clients.filter((row) => row.user_id === userId))
    })
  }

  async updateClientStatus(id: string, status: ClientStatus) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.clients.find((item) => item.id === id)
      if (!row) return null
      row.status = status
      await this.persist()
      return clone(row)
    })
  }

  async listOutreachMessages(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.outreach_messages.filter((row) => row.user_id === userId))
    })
  }

  async insertOutreachBatch(rows: OutreachInsert[]) {
    return this.lock(async () => {
      const db = await this.load()
      const created: { client: Client; message: OutreachMessage }[] = []
      const now = new Date().toISOString()
      for (const row of rows) {
        const client: Client = {
          id: randomUUID(),
          user_id: row.user_id,
          name: row.name,
          company: row.company,
          email: row.email,
          linkedin_url: row.linkedin_url,
          notes: row.notes,
          status: "lead",
          created_at: now,
        }
        const message: OutreachMessage = {
          id: randomUUID(),
          client_id: client.id,
          user_id: row.user_id,
          subject: row.subject,
          body: row.body,
          channel: row.channel,
          status: "draft",
          sent_at: null,
          created_at: now,
        }
        db.clients.push(client)
        db.outreach_messages.push(message)
        created.push({ client, message })
      }
      if (created.length) await this.persist()
      return clone(created)
    })
  }

  async approveOutreach(id: string) {
    return this.lock(async () => {
      const db = await this.load()
      const message = db.outreach_messages.find((item) => item.id === id)
      if (!message) return null
      const client = db.clients.find((item) => item.id === message.client_id)
      if (!client) return null
      if (message.status === "sent" || message.status === "replied") {
        return { error: "This draft is already past approval.", http: 409 as const }
      }
      if (message.status === "draft") message.status = "approved"
      await this.persist()
      return { message: clone(message), client: clone(client) }
    })
  }

  async markOutreachSent(id: string) {
    return this.lock(async () => {
      const db = await this.load()
      const message = db.outreach_messages.find((item) => item.id === id)
      if (!message) return null
      const client = db.clients.find((item) => item.id === message.client_id)
      if (!client) return null
      if (message.status === "replied") {
        return { error: "This note is already marked replied.", http: 409 as const }
      }
      if (message.status !== "sent") {
        message.status = "sent"
        message.sent_at = new Date().toISOString()
        if (client.status === "lead") client.status = "contacted"
      }
      await this.persist()
      return { message: clone(message), client: clone(client) }
    })
  }

  async listWorkItems(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.work_items.filter((row) => row.user_id === userId))
    })
  }

  async getWorkItem(id: string) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.work_items.find((item) => item.id === id)
      return row ? clone(row) : null
    })
  }

  async insertWorkItem(row: WorkInsert): Promise<WorkItem> {
    return this.lock(async () => {
      const db = await this.load()
      const created: WorkItem = {
        id: randomUUID(),
        user_id: row.user_id,
        client_id: row.client_id,
        title: row.title,
        brief: row.brief,
        deliverable: null,
        status: "queued",
        agent_notes: "Queued. Producer has not written the deliverable yet.",
        created_at: new Date().toISOString(),
      }
      db.work_items.push(created)
      await this.persist()
      return clone(created)
    })
  }

  async saveProducerResult(id: string, patch: WorkProducerPatch) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.work_items.find((item) => item.id === id)
      if (!row) return null
      row.deliverable = patch.deliverable
      row.agent_notes = patch.agent_notes
      row.status = "review"
      await this.persist()
      return clone(row)
    })
  }

  async setWorkStatus(id: string, status: "queued" | "in_progress" | "review") {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.work_items.find((item) => item.id === id)
      if (!row) return null
      row.status = status
      await this.persist()
      return clone(row)
    })
  }

  async markWorkDelivered(id: string) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.work_items.find((item) => item.id === id)
      if (!row) return null
      row.status = "delivered"
      await this.persist()
      return clone(row)
    })
  }

  async listTransactions(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.transactions.filter((row) => row.user_id === userId))
    })
  }

  async revenueFor(relatedId: string) {
    return this.lock(async () => {
      const db = await this.load()
      const row = db.transactions.find(
        (item) => item.related_id === relatedId && item.type === "revenue",
      )
      return row ? clone(row) : null
    })
  }

  async insertRevenue(row: TransactionInsert): Promise<Transaction> {
    return this.lock(async () => {
      const db = await this.load()
      const created: Transaction = {
        id: randomUUID(),
        user_id: row.user_id,
        type: "revenue",
        amount: row.amount,
        description: row.description,
        related_id: row.related_id,
        created_at: new Date().toISOString(),
      }
      db.transactions.push(created)
      await this.persist()
      return clone(created)
    })
  }

  async listAgentRuns(userId: string) {
    return this.lock(async () => {
      const db = await this.load()
      return clone(db.agent_runs.filter((row) => row.user_id === userId))
    })
  }

  async insertAgentRun(row: AgentRunDraft): Promise<AgentRun> {
    return this.lock(async () => {
      const db = await this.load()
      const created: AgentRun = {
        id: randomUUID(),
        user_id: row.user_id,
        agent_name: row.agent_name,
        input: row.input,
        output: row.output,
        status: row.status,
        created_at: new Date().toISOString(),
      }
      db.agent_runs.push(created)
      await this.persist()
      return clone(created)
    })
  }

  async getPreferences() {
    return this.lock(async () => clone(hydratePreferences((await this.load()).preferences)))
  }

  async updatePreferences(patch: PreferencesPatch) {
    return this.lock(async () => {
      const db = await this.load()
      db.preferences = hydratePreferences(db.preferences)
      if (patch.auto_mode !== undefined) db.preferences.auto_mode = patch.auto_mode
      if (patch.notifications) {
        db.preferences.notifications = {
          ...db.preferences.notifications,
          ...patch.notifications,
        }
      }
      if (patch.agents) {
        for (const [name, setting] of Object.entries(patch.agents)) {
          const current = db.preferences.agents[name] ?? {
            enabled: false,
            standing_rule: "",
          }
          db.preferences.agents[name] = {
            enabled: setting.enabled ?? current.enabled,
            standing_rule: setting.standing_rule ?? current.standing_rule,
          }
        }
      }
      await this.persist()
      return clone(db.preferences)
    })
  }
}
