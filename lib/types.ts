export type OpportunityType =
  | "gig"
  | "product_idea"
  | "client_lead"
  | "arbitrage"
  | "other"

export type OpportunityStatus =
  | "new"
  | "saved"
  | "in_progress"
  | "completed"
  | "dismissed"

export type ProductStatus = "draft" | "ready" | "published" | "sold"

export type ClientStatus =
  | "lead"
  | "contacted"
  | "replied"
  | "negotiating"
  | "won"
  | "lost"

export type OutreachChannel = "email" | "linkedin" | "twitter"

export type OutreachStatus = "draft" | "approved" | "sent" | "replied"

export type WorkStatus = "queued" | "in_progress" | "review" | "delivered"

export type TransactionType = "deposit" | "withdrawal" | "revenue" | "expense"

export type Json =
  | null
  | string
  | number
  | boolean
  | Json[]
  | { [key: string]: Json }

export type JsonObject = { [key: string]: Json }

export interface Profile {
  id: string
  full_name: string | null
  skills: string[]
  target_niches: string[]
  created_at: string
}

export interface Opportunity {
  id: string
  user_id: string
  title: string
  description: string | null
  source_url: string | null
  type: OpportunityType | null
  estimated_revenue: number | null
  estimated_hours: number | null
  capital_required: number
  confidence_score: number | null
  status: OpportunityStatus
  raw_data: JsonObject | null
  created_at: string
  updated_at: string
}

export interface ProductFile {
  name: string
  kind: string
  content: string
}

export interface ChecklistItem {
  id: string
  label: string
  done: boolean
}

export interface Product {
  id: string
  user_id: string
  opportunity_id: string | null
  title: string | null
  description: string | null
  sales_copy: string | null
  price: number | null
  files: ProductFile[] | null
  /** Local extension of the products table. A SQL adapter should store this as jsonb. */
  launch_checklist: ChecklistItem[] | null
  status: ProductStatus
  platform: string | null
  created_at: string
}

export interface ProductDraft {
  user_id: string
  opportunity_id: string | null
  title: string
  description: string
  sales_copy: string
  price: number
  files: ProductFile[]
  launch_checklist: ChecklistItem[]
  platform: string
}

export interface Client {
  id: string
  user_id: string
  name: string | null
  company: string | null
  email: string | null
  linkedin_url: string | null
  notes: string | null
  status: ClientStatus
  created_at: string
}

export interface OutreachMessage {
  id: string
  client_id: string
  user_id: string
  subject: string | null
  body: string | null
  channel: OutreachChannel | null
  status: OutreachStatus
  sent_at: string | null
  created_at: string
}

export interface WorkItem {
  id: string
  user_id: string
  client_id: string | null
  title: string | null
  brief: string | null
  deliverable: string | null
  status: WorkStatus
  agent_notes: string | null
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType | null
  amount: number | null
  description: string | null
  related_id: string | null
  created_at: string
}

export interface AgentRun {
  id: string
  user_id: string
  agent_name: string | null
  input: JsonObject | null
  output: JsonObject | null
  status: string | null
  created_at: string
}

export interface AgentSetting {
  enabled: boolean
  standing_rule: string
}

export interface AppPreferences {
  /** When true, Coordinator may draft a product or an outreach note. It still cannot publish, send, or deliver. */
  auto_mode: boolean
  notifications: {
    scout_alerts: boolean
    pipeline_replies: boolean
    weekly_summary: boolean
  }
  agents: Record<string, AgentSetting>
}

/**
 * Local snapshot. Table fields match the Postgres schema.
 * `preferences` is app state (toggles, notification intent) and is not a SQL table.
 * A database adapter can keep preferences in its own settings table later.
 */
export interface DatabaseSnapshot {
  profiles: Profile[]
  opportunities: Opportunity[]
  products: Product[]
  clients: Client[]
  outreach_messages: OutreachMessage[]
  work_items: WorkItem[]
  transactions: Transaction[]
  agent_runs: AgentRun[]
  preferences: AppPreferences
}

export interface OpportunityDraft {
  user_id: string
  title: string
  description: string | null
  source_url: string | null
  type: OpportunityType
  estimated_revenue: number
  estimated_hours: number
  capital_required: number
  confidence_score: number
  status?: OpportunityStatus
  raw_data: JsonObject | null
}

export interface AgentRunDraft {
  user_id: string
  agent_name: string
  input: JsonObject
  output: JsonObject | null
  status: string
}

export interface ScoutRunResult {
  ok: true
  mode: "local" | "anthropic"
  model: string | null
  inserted: { id: string; title: string; score: number }[]
  discarded: { title: string; reason: string }[]
  message: string
}
