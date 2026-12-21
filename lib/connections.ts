import { hephaestusConfigured, hephaestusOnline, hephaestusUrl } from "@/lib/llm"
import { anthropicKeyFromEnv, anthropicModelName, readSecrets, updateSecrets } from "@/lib/secrets"

export interface ConnectionSnapshot {
  hephaestus: {
    key_found: boolean
    online: boolean
    url: string
  }
  anthropic: {
    configured: boolean
    source: "environment" | "saved" | "none"
    model: string
  }
  gmail: {
    oauth_ready: boolean
    connected: boolean
    email: string | null
  }
  stripe: {
    connected: boolean
    account_id: string | null
    account_name: string | null
    livemode: boolean | null
  }
  supabase: {
    connected: boolean
    url: string | null
    service_role_saved: boolean
  }
  redirect_uri: string
}

export async function connectionSnapshot(): Promise<ConnectionSnapshot> {
  const secrets = await readSecrets()
  const envKey = Boolean(anthropicKeyFromEnv())
  const savedKey = Boolean(secrets.anthropic_api_key?.trim())
  return {
    hephaestus: {
      key_found: hephaestusConfigured(),
      online: await hephaestusOnline(),
      url: hephaestusUrl(),
    },
    anthropic: {
      configured: envKey || savedKey,
      source: envKey ? "environment" : savedKey ? "saved" : "none",
      model: await anthropicModelName(),
    },
    gmail: {
      oauth_ready: Boolean(secrets.google?.client_id && secrets.google.client_secret),
      connected: Boolean(secrets.google?.refresh_token),
      email: secrets.google?.email ?? null,
    },
    stripe: {
      connected: Boolean(secrets.stripe?.secret_key && secrets.stripe.account_id),
      account_id: secrets.stripe?.account_id ?? null,
      account_name: secrets.stripe?.account_name ?? null,
      livemode: secrets.stripe?.livemode ?? null,
    },
    supabase: {
      connected: Boolean(secrets.supabase?.url && secrets.supabase.anon_key),
      url: secrets.supabase?.url ?? null,
      service_role_saved: Boolean(secrets.supabase?.service_role_key),
    },
    redirect_uri: "http://127.0.0.1:3000/api/connections/google/callback",
  }
}

function scrub(message: string, secret: string): string {
  if (!secret) return message
  return message.split(secret).join("••••")
}

export async function testAnthropic(apiKey: string, model: string): Promise<void> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 16,
      messages: [{ role: "user", content: "Reply with the single word ready." }],
    }),
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
    const detail = payload?.error?.message || `Claude refused the key (${response.status}).`
    throw new Error(scrub(detail, apiKey))
  }
}

export async function saveAnthropic(apiKey: string, model: string): Promise<void> {
  if (!apiKey.startsWith("sk-ant-")) {
    throw new Error("A Claude key starts with sk-ant-.")
  }
  await testAnthropic(apiKey, model)
  await updateSecrets((current) => ({
    ...current,
    anthropic_api_key: apiKey,
    anthropic_model: model,
  }))
}

export async function clearAnthropic(): Promise<void> {
  await updateSecrets((current) => {
    const next = { ...current }
    delete next.anthropic_api_key
    delete next.anthropic_model
    return next
  })
}

interface StripeAccount {
  id?: string
  email?: string
  livemode?: boolean
  settings?: { dashboard?: { display_name?: string } }
  business_profile?: { name?: string }
}

export async function saveStripe(secretKey: string): Promise<StripeAccount> {
  if (!secretKey.startsWith("sk_") && !secretKey.startsWith("rk_")) {
    throw new Error("Use a Stripe secret or restricted key. A publishable key stays out of the desk.")
  }
  const response = await fetch("https://api.stripe.com/v1/account", {
    headers: { authorization: `Bearer ${secretKey}` },
  })
  const payload = (await response.json().catch(() => null)) as (StripeAccount & { error?: { message?: string } }) | null
  if (!response.ok || !payload?.id) {
    const detail = payload?.error?.message || `Stripe refused the key (${response.status}).`
    throw new Error(scrub(detail, secretKey))
  }
  await updateSecrets((current) => ({
    ...current,
    stripe: {
      secret_key: secretKey,
      account_id: payload.id,
      account_name: payload.settings?.dashboard?.display_name || payload.business_profile?.name || payload.email || payload.id,
      livemode: Boolean(payload.livemode),
      connected_at: new Date().toISOString(),
    },
  }))
  return payload
}

export async function clearStripe(): Promise<void> {
  await updateSecrets((current) => {
    const next = { ...current }
    delete next.stripe
    return next
  })
}

export async function saveSupabase(input: {
  url: string
  anonKey: string
  serviceRoleKey: string
}): Promise<void> {
  let parsed: URL
  try {
    parsed = new URL(input.url)
  } catch {
    throw new Error("Supabase URL must be the project URL from the dashboard.")
  }
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) {
    throw new Error("Use the https project URL that ends in supabase.co.")
  }
  if (input.anonKey.length < 20) throw new Error("The anon key is missing.")
  const response = await fetch(`${parsed.origin}/auth/v1/health`, {
    headers: {
      apikey: input.anonKey,
      authorization: `Bearer ${input.anonKey}`,
    },
  })
  if (!response.ok) {
    throw new Error(`Supabase did not answer health (${response.status}).`)
  }
  await updateSecrets((current) => ({
    ...current,
    supabase: {
      url: parsed.origin,
      anon_key: input.anonKey,
      service_role_key: input.serviceRoleKey || undefined,
      connected_at: new Date().toISOString(),
    },
  }))
}

export async function clearSupabase(): Promise<void> {
  await updateSecrets((current) => {
    const next = { ...current }
    delete next.supabase
    return next
  })
}

export async function saveGoogleClient(clientId: string, clientSecret: string): Promise<void> {
  if (!clientId.endsWith(".apps.googleusercontent.com")) {
    throw new Error("The Google client ID ends with .apps.googleusercontent.com.")
  }
  if (clientSecret.trim().length < 8) throw new Error("The Google client secret is missing.")
  await updateSecrets((current) => ({
    ...current,
    google: {
      client_id: clientId.trim(),
      client_secret: clientSecret.trim(),
      refresh_token: current.google?.refresh_token,
      email: current.google?.email,
      connected_at: current.google?.connected_at,
    },
  }))
}

export async function clearGoogle(): Promise<void> {
  await updateSecrets((current) => {
    const next = { ...current }
    delete next.google
    return next
  })
}
