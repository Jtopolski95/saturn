import { readSecrets, updateSecrets } from "@/lib/secrets"

const COMPOSE = "https://www.googleapis.com/auth/gmail.compose"
const EMAIL = "https://www.googleapis.com/auth/userinfo.email"

export function gmailScopes(): string {
  return `${COMPOSE} ${EMAIL}`
}

export function encodeDraft(input: { to: string; subject: string; body: string }): string {
  const subject = input.subject.replace(/[\r\n]+/g, " ").trim()
  const message = [
    `To: ${input.to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.body,
  ].join("\r\n")
  return Buffer.from(message).toString("base64url")
}

async function accessToken(): Promise<string> {
  const secrets = await readSecrets()
  const google = secrets.google
  if (!google?.client_id || !google.client_secret || !google.refresh_token) {
    throw new Error("Gmail is not connected.")
  }
  const body = new URLSearchParams({
    client_id: google.client_id,
    client_secret: google.client_secret,
    refresh_token: google.refresh_token,
    grant_type: "refresh_token",
  })
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  })
  const payload = (await response.json().catch(() => null)) as { access_token?: string; error_description?: string } | null
  if (!response.ok || !payload?.access_token) {
    throw new Error(payload?.error_description || "Google did not refresh the Gmail connection.")
  }
  return payload.access_token
}

export async function exchangeGoogleCode(code: string, redirectUri: string): Promise<{ email: string }> {
  const secrets = await readSecrets()
  const google = secrets.google
  if (!google?.client_id || !google.client_secret) {
    throw new Error("Save the Google OAuth client before connecting.")
  }
  const body = new URLSearchParams({
    code,
    client_id: google.client_id,
    client_secret: google.client_secret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  })
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  })
  const payload = (await response.json().catch(() => null)) as {
    access_token?: string
    refresh_token?: string
    error_description?: string
  } | null
  if (!response.ok || !payload?.access_token) {
    throw new Error(payload?.error_description || "Google did not return a token.")
  }
  const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { authorization: `Bearer ${payload.access_token}` },
  })
  const user = (await profile.json().catch(() => null)) as { email?: string } | null
  const email = user?.email?.trim() || ""
  if (!profile.ok || !email) throw new Error("Google did not share the account email.")
  await updateSecrets((current) => ({
    ...current,
    google: {
      client_id: google.client_id,
      client_secret: google.client_secret,
      refresh_token: payload.refresh_token || current.google?.refresh_token,
      email,
      connected_at: new Date().toISOString(),
    },
  }))
  if (!payload.refresh_token && !google.refresh_token) {
    throw new Error("Google did not return a refresh token. Remove the app's access in your Google account and connect again.")
  }
  return { email }
}

/**
 * Creates one Gmail draft. This function never calls the send endpoint.
 */
export async function createGmailDraft(input: { to: string; subject: string; body: string }): Promise<string> {
  const token = await accessToken()
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ message: { raw: encodeDraft(input) } }),
  })
  const payload = (await response.json().catch(() => null)) as { id?: string; error?: { message?: string } } | null
  if (!response.ok || !payload?.id) {
    throw new Error(payload?.error?.message || "Gmail did not save the draft.")
  }
  return payload.id
}
