"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Blocks,
  Bot,
  Columns3,
  Compass,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Package,
  Plug,
  ScrollText,
  Settings,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { initials } from "@/lib/format"

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tools", label: "Tools", icon: Blocks },
  { href: "/results", label: "Results", icon: ScrollText },
  { href: "/opportunities", label: "Opportunities", icon: Compass },
  { href: "/products", label: "Products", icon: Package },
  { href: "/pipeline", label: "Pipeline", icon: Columns3 },
  { href: "/work", label: "Work", icon: ListChecks },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/connections", label: "Connections", icon: Plug },
  { href: "/settings", label: "Settings", icon: Settings },
]

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-md bg-[#efe7d6] font-display text-lg text-[#1c1915]">
        L
      </span>
      <span className="font-display text-2xl tracking-tight text-[#f4efe6]">Leverage</span>
    </Link>
  )
}

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: boolean
}) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Primary">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href)
        const className = `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
          active
            ? "bg-[#efe7d6] text-[#1c1915]"
            : "text-[#e6dccb] hover:bg-white/10"
        }`
        const content = (
          <>
            <item.icon className="size-4 shrink-0" aria-hidden />
            {item.label}
          </>
        )
        if (onNavigate) {
          return (
            <SheetClose asChild key={item.href}>
              <Link href={item.href} className={className} aria-current={active ? "page" : undefined}>
                {content}
              </Link>
            </SheetClose>
          )
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            className={className}
            aria-current={active ? "page" : undefined}
          >
            {content}
          </Link>
        )
      })}
    </nav>
  )
}

export function AppShell({
  name,
  children,
}: {
  name: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const page = NAV.find((item) => isActive(pathname, item.href))

  async function signOut() {
    await fetch("/api/session", { method: "DELETE" })
    window.location.href = "/login"
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#1c1915] px-3 py-4 md:flex">
        <div className="px-2 pb-4">
          <Wordmark />
          <p className="mt-2 px-0.5 text-xs text-[#b7ad9e]">Desktop · this machine</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <NavLinks pathname={pathname} />
        </div>
        <div className="mt-auto">
          <Separator className="mb-3 bg-white/10" />
          <div className="flex items-center gap-3 px-2">
            <span className="grid size-9 place-items-center rounded-full bg-[#efe7d6] text-xs font-semibold text-[#1c1915]">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#f4efe6]">{name}</p>
              <p className="text-xs text-[#b7ad9e]">Local profile</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="mt-2 h-11 w-full justify-start text-[#e6dccb] hover:bg-white/10 hover:text-white"
            onClick={signOut}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b bg-background/90 px-4 py-2 backdrop-blur md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="size-11" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[min(100%,20rem)] border-0 text-[#f4efe6] data-[side=left]:w-[min(100%,20rem)] [&_[data-slot=sheet-close]]:text-[#f4efe6] [&_[data-slot=sheet-close]]:hover:bg-white/10"
              style={{ backgroundColor: "#1c1915", color: "#f4efe6" }}
            >
              <SheetHeader className="px-1 pb-2">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <Wordmark />
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-2">
                <NavLinks pathname={pathname} onNavigate />
              </div>
              <div className="mt-auto px-2 pt-4 pb-16">
                <Button
                  variant="ghost"
                  className="h-11 w-full justify-start text-[#e6dccb] hover:bg-white/10 hover:text-white"
                  onClick={signOut}
                >
                  <LogOut />
                  Sign out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
          <div className="min-w-0">
            <p className="font-display text-xl leading-none text-foreground">Leverage</p>
            <p className="truncate text-xs text-muted-foreground">{page?.label}</p>
          </div>
          <span className="ml-auto grid size-9 place-items-center rounded-full bg-[#1c1915] text-xs font-semibold text-[#efe7d6]">
            {initials(name)}
          </span>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
