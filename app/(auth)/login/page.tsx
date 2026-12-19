import type { Metadata } from "next"
import { LoginPanel } from "@/app/(auth)/login/login-panel"
import { getRepository } from "@/lib/db"

export const metadata: Metadata = { title: "Sign in" }
export const dynamic = "force-dynamic"

export default async function LoginPage() {
  const profile = await getRepository().getPrimaryProfile()
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-[#1c1915] p-10 pb-20 text-[#f4efe6] md:flex">
        <p className="font-display text-3xl">Leverage</p>
        <div>
          <h2 className="max-w-md font-display text-5xl leading-[1.05] tracking-tight">
            Agents research. You decide.
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-[#d9d0c3]">
            Approve, publish, send, and deliver. The ledger tracks capital inside the app and does not move money.
          </p>
        </div>
        <p className="text-xs text-[#b7ad9e]">Phase 1 · local store</p>
      </section>
      <section className="flex items-center px-6 py-16">
        <LoginPanel
          name={profile.full_name ?? "Jon Topolski"}
          skills={profile.skills}
          niches={profile.target_niches}
        />
      </section>
    </div>
  )
}
