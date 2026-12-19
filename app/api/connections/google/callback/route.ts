import { NextResponse } from "next/server"
import { exchangeGoogleCode } from "@/lib/gmail"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function cookieValue(header: string, name: string): string {
  return (
    header
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? ""
  )
}

function back(origin: string, message: string, ok: boolean) {
  const url = new URL("/connections", origin)
  if (ok) url.searchParams.set("connected", "gmail")
  else url.searchParams.set("error", message)
  const response = NextResponse.redirect(url)
  response.cookies.set("leverage_google_state", "", { path: "/", maxAge: 0 })
  response.cookies.set("leverage_google_redirect", "", { path: "/", maxAge: 0 })
  return response
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const origin = url.host === "localhost:3000" || url.host === "127.0.0.1:3000" ? url.origin : "http://127.0.0.1:3000"
  const code = url.searchParams.get("code") || ""
  const state = url.searchParams.get("state") || ""
  const cookie = request.headers.get("cookie") || ""
  const saved = cookieValue(cookie, "leverage_google_state")
  const redirectUri = decodeURIComponent(cookieValue(cookie, "leverage_google_redirect"))
  if (!code || !state || !saved || saved !== state || !redirectUri.endsWith("/api/connections/google/callback")) {
    return back(origin, "Google sign-in did not match this desk. Try Connect again.", false)
  }
  try {
    await exchangeGoogleCode(code, redirectUri)
    return back(origin, "Gmail connected.", true)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Google connection failed."
    return back(origin, message, false)
  }
}
