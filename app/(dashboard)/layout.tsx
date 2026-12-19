import { redirect } from "next/navigation"
import { AppShell } from "@/components/layout/app-shell"
import { getSessionProfile } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getSessionProfile()
  if (!profile) redirect("/login")
  return <AppShell name={profile.full_name ?? "Jon Topolski"}>{children}</AppShell>
}
