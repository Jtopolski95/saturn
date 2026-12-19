import { randomBytes } from "node:crypto"
import { readFileSync } from "node:fs"
import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

export interface GoogleSecret {
  client_id: string
  client_secret: string
  refresh_token?: string
  email?: string
  connected_at?: string
}

export interface StripeSecret {
  secret_key: string
  account_id?: string
  account_name?: string
  livemode?: boolean
  connected_at?: string
}

export interface SupabaseSecret {
  url: string
  anon_key: string
  service_role_key?: string
  connected_at?: string
}

export interface SecretFile {
  anthropic_api_key?: string
  anthropic_model?: string
  google?: GoogleSecret
  stripe?: StripeSecret
  supabase?: SupabaseSecret
}

const FILE = path.join(process.cwd(), "data", "secrets.json")

let chain: Promise<unknown> = Promise.resolve()

function lock<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(task, task)
  chain = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function googleRedirectUri(): string {
  return "http://127.0.0.1:3000/api/connections/google/callback"
}

export function readSecretsSync(): SecretFile {
  try {
    const parsed = JSON.parse(readFileSync(FILE, "utf8")) as SecretFile
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

export function anthropicKeySync(): string {
  const fromEnv = anthropicKeyFromEnv()
  if (fromEnv) return fromEnv
  return readSecretsSync().anthropic_api_key?.trim() ?? ""
}

export function anthropicModelSync(): string {
  const fromEnv = process.env.ANTHROPIC_MODEL?.trim()
  if (fromEnv) return fromEnv
  return readSecretsSync().anthropic_model?.trim() || "claude-sonnet-4-5"
}

export async function readSecrets(): Promise<SecretFile> {
  try {
    const raw = await readFile(FILE, "utf8")
    const parsed = JSON.parse(raw) as SecretFile
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

export async function updateSecrets(change: (current: SecretFile) => SecretFile): Promise<SecretFile> {
  return lock(async () => {
    const next = change(await readSecrets())
    await mkdir(path.dirname(FILE), { recursive: true })
    const temp = `${FILE}.${randomBytes(4).toString("hex")}.tmp`
    await writeFile(temp, JSON.stringify(next), { mode: 0o600 })
    await chmod(temp, 0o600)
    await rename(temp, FILE)
    await chmod(FILE, 0o600)
    return next
  })
}

export function anthropicKeyFromEnv(): string {
  return process.env.ANTHROPIC_API_KEY?.trim() ?? ""
}

export async function anthropicKey(): Promise<string> {
  const fromEnv = anthropicKeyFromEnv()
  if (fromEnv) return fromEnv
  const saved = (await readSecrets()).anthropic_api_key?.trim() ?? ""
  return saved
}

export async function anthropicModelName(): Promise<string> {
  const fromEnv = process.env.ANTHROPIC_MODEL?.trim()
  if (fromEnv) return fromEnv
  const saved = (await readSecrets()).anthropic_model?.trim()
  return saved || "claude-sonnet-4-5"
}
