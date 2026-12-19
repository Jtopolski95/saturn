import type {
  AgentRun,
  AgentRunDraft,
  AppPreferences,
  Client,
  ClientStatus,
  DatabaseSnapshot,
  ChecklistItem,
  Opportunity,
  OpportunityDraft,
  OpportunityStatus,
  OutreachChannel,
  OutreachMessage,
  Product,
  ProductDraft,
  Profile,
  Transaction,
  WorkItem,
} from "@/lib/types"

export interface ProfilePatch {
  full_name?: string | null
  skills?: string[]
  target_niches?: string[]
}

export interface PreferencesPatch {
  auto_mode?: boolean
  notifications?: Partial<AppPreferences["notifications"]>
  agents?: Record<string, { enabled?: boolean; standing_rule?: string }>
}

export interface WorkInsert {
  user_id: string
  client_id: string | null
  title: string
  brief: string
}

export interface WorkProducerPatch {
  deliverable: string
  agent_notes: string
  status: "review"
}

export interface TransactionInsert {
  user_id: string
  type: "revenue"
  amount: number
  description: string
  related_id: string
}

export interface OutreachInsert {
  user_id: string
  name: string
  company: string
  email: string | null
  linkedin_url: string | null
  notes: string
  channel: OutreachChannel
  subject: string
  body: string
}

export interface OutreachActionResult {
  message: OutreachMessage
  client: Client
}

export type OutreachMutation = OutreachActionResult | { error: string; http: 409 } | null

/**
 * Storage seam. Callers depend on this interface, not on JSON or SQL.
 * Replace FileRepository with a Postgres implementation that uses the same
 * table shapes from the Leverage spec.
 */
export interface LeverageRepository {
  getPrimaryProfile(): Promise<Profile>
  updateProfile(id: string, patch: ProfilePatch): Promise<Profile>
  listOpportunities(userId: string): Promise<Opportunity[]>
  insertOpportunities(rows: OpportunityDraft[]): Promise<Opportunity[]>
  updateOpportunity(
    id: string,
    patch: { status: OpportunityStatus },
  ): Promise<Opportunity | null>
  listProducts(userId: string): Promise<Product[]>
  getProduct(id: string): Promise<Product | null>
  insertProduct(draft: ProductDraft): Promise<Product>
  updateProductChecklist(id: string, items: ChecklistItem[]): Promise<Product | null>
  listClients(userId: string): Promise<Client[]>
  updateClientStatus(id: string, status: ClientStatus): Promise<Client | null>
  listOutreachMessages(userId: string): Promise<OutreachMessage[]>
  insertOutreachBatch(
    rows: OutreachInsert[],
  ): Promise<{ client: Client; message: OutreachMessage }[]>
  approveOutreach(id: string): Promise<OutreachMutation>
  markOutreachSent(id: string): Promise<OutreachMutation>
  listWorkItems(userId: string): Promise<WorkItem[]>
  getWorkItem(id: string): Promise<WorkItem | null>
  insertWorkItem(row: WorkInsert): Promise<WorkItem>
  saveProducerResult(id: string, patch: WorkProducerPatch): Promise<WorkItem | null>
  setWorkStatus(id: string, status: "queued" | "in_progress" | "review"): Promise<WorkItem | null>
  markWorkDelivered(id: string): Promise<WorkItem | null>
  listTransactions(userId: string): Promise<Transaction[]>
  insertRevenue(row: TransactionInsert): Promise<Transaction>
  revenueFor(relatedId: string): Promise<Transaction | null>
  listAgentRuns(userId: string): Promise<AgentRun[]>
  insertAgentRun(row: AgentRunDraft): Promise<AgentRun>
  getPreferences(): Promise<AppPreferences>
  updatePreferences(patch: PreferencesPatch): Promise<AppPreferences>
  snapshot(): Promise<DatabaseSnapshot>
}
