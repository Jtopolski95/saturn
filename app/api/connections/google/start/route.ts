import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { gmailScopes } from "@/lib/gmail"
import { readSecrets } from "@/lib/secrets"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function deskOrigin(request: Request): string {
  const host = new URL(request.url).host
  if (host === "localhost:3000" || host === "127.0.0.1:3000") return `http://${host}`
  return "http://127.0.0.1:3000"
}

export async function GET(request: Request) {
  const origin = deskOrigin(request)
  const google = (await readSecrets()).google
  if (!google?.client_id || !google.client_secret) {
    return NextResponse.redirect(new URL("/connections?error=Save+the+Google+OAuth+client+first.", origin))
  }
  const state = randomBytes(16).toString("hex")
  const redirectUri = `${origin}/api/connections/google/callback`
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  url.searchParams.set("client_id", google.client_id)
  url.searchParams.set("redirect_uri", redirectUri)
  url.searchParams.set("response_type", "code")
  url.searchParams.set("scope", gmailScopes())
  url.searchParams.set("access_type", "offline")
  url.searchParams.set("prompt", "consent")
  url.searchParams.set("state", state)
  const response = NextResponse.redirect(url)
  response.cookies.set("leverage_google_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  })
  response.cookies.set("leverage_google_redirect", redirectUri, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  })
  return response
}
