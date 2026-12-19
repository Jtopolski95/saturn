import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname.startsWith("/login") || pathname.startsWith("/api/session")) {
    return NextResponse.next()
  }

  const session = request.cookies.get("leverage_session")?.value
  if (session === "active") return NextResponse.next()

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const url = request.nextUrl.clone()
  url.pathname = "/login"
  const next = `${pathname}${request.nextUrl.search}`
  if (next.startsWith("/") && !next.startsWith("//")) {
    url.searchParams.set("next", next)
  }
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
