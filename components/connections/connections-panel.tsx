"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ConnectionSnapshot } from "@/lib/connections"

async function send(path: string, method: "POST" | "DELETE", body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = (await response.json()) as { error?: string; note?: string }
  if (!response.ok) throw new Error(payload.error || "Could not update the connection")
  return payload.note || "Saved"
}

export function ConnectionsPanel({
  connections,
  notice,
}: {
  connections: ConnectionSnapshot
  notice: string | null
}) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [claudeKey, setClaudeKey] = useState("")
  const [model, setModel] = useState(connections.anthropic.model)
  const [stripeKey, setStripeKey] = useState("")
  const [supabaseUrl, setSupabaseUrl] = useState(connections.supabase.url ?? "")
  const [anonKey, setAnonKey] = useState("")
  const [serviceKey, setServiceKey] = useState("")
  const [clientId, setClientId] = useState("")
  const [clientSecret, setClientSecret] = useState("")

  async function run(id: string, task: () => Promise<string>) {
    setPending(id)
    try {
      toast.success(await task())
      setClaudeKey("")
      setStripeKey("")
      setAnonKey("")
      setServiceKey("")
      setClientSecret("")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the connection")
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <p className="rounded-xl bg-card px-4 py-3 text-sm ring-1 ring-foreground/10">{notice}</p>
      ) : null}
      <section className="space-y-2 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="text-lg font-medium">Hephaestus (local brain)</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {connections.hephaestus.online
            ? `Running at ${connections.hephaestus.url}. Every draft is written here, on this computer.`
            : connections.hephaestus.key_found
              ? `Not answering at ${connections.hephaestus.url}. Start it with Start-Hephaestus.ps1 or the Hephaestus icon. Until then, drafts go to Claude if it's connected, otherwise the built-in writers.`
              : "No Saturn key found in your Hephaestus folder. Run Setup-Hephaestus.ps1, then reload this page."}
        </p>
      </section>
      <section className="space-y-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <header>
          <h2 className="text-lg font-medium">Claude (web research)</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {connections.anthropic.configured
              ? `Connected via ${connections.anthropic.source === "environment" ? "the environment" : "a key saved on this machine"}. Model ${connections.anthropic.model}.`
              : "Not connected. Without it, Scout and Outreach can't research the live web and use their built-in lists; Product Creator drafts without a market scan."}
          </p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="claude-key">API key</Label>
            <Input
              id="claude-key"
              type="password"
              autoComplete="off"
              className="h-11"
              value={claudeKey}
              onChange={(event) => setClaudeKey(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="claude-model">Model</Label>
            <Input id="claude-model" className="h-11" value={model} onChange={(event) => setModel(event.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11"
            disabled={pending !== null}
            onClick={() => run("claude", () => send("/api/connections/anthropic", "POST", { api_key: claudeKey, model }))}
          >
            {pending === "claude" ? "Checking…" : "Test and save"}
          </Button>
          {connections.anthropic.source === "saved" ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending !== null}
              onClick={() => run("claude-off", () => send("/api/connections/anthropic", "DELETE"))}
            >
              Remove saved key
            </Button>
          ) : null}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          An environment key is used first. The saved key stays in data/secrets.json and is never shown again.
        </p>
      </section>

      <section className="space-y-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <header>
          <h2 className="text-lg font-medium">Gmail and Google OAuth</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {connections.gmail.connected
              ? `Connected as ${connections.gmail.email}. Drafts can be filed in Gmail. Nothing is sent.`
              : connections.gmail.oauth_ready
                ? "OAuth client saved. Connect the Google account that should hold the drafts."
                : "Not connected. Add a Google OAuth client, then sign in."}
          </p>
        </header>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="google-id">Client ID</Label>
            <Input id="google-id" className="h-11" value={clientId} onChange={(event) => setClientId(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="google-secret">Client secret</Label>
            <Input
              id="google-secret"
              type="password"
              autoComplete="off"
              className="h-11"
              value={clientSecret}
              onChange={(event) => setClientSecret(event.target.value)}
            />
          </div>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Register both redirect URIs in Google Cloud: http://127.0.0.1:3000/api/connections/google/callback and http://localhost:3000/api/connections/google/callback. Scope is Gmail compose plus your email address.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11"
            disabled={pending !== null}
            onClick={() =>
              run("google", () => send("/api/connections/google", "POST", { client_id: clientId, client_secret: clientSecret }))
            }
          >
            {pending === "google" ? "Saving…" : "Save OAuth client"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={pending !== null || !connections.gmail.oauth_ready}
            onClick={() => {
              window.location.href = "/api/connections/google/start"
            }}
          >
            Connect Gmail
          </Button>
          {connections.gmail.oauth_ready ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending !== null}
              onClick={() => run("google-off", () => send("/api/connections/google", "DELETE"))}
            >
              Disconnect
            </Button>
          ) : null}
        </div>
      </section>

      <section className="space-y-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <header>
          <h2 className="text-lg font-medium">Stripe</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {connections.stripe.connected
              ? `Linked to ${connections.stripe.account_name} (${connections.stripe.account_id}). ${connections.stripe.livemode ? "Live mode." : "Test mode."}`
              : "Not connected. A secret or restricted key is checked against your Stripe account."}
          </p>
        </header>
        <div className="space-y-2">
          <Label htmlFor="stripe-key">Secret or restricted key</Label>
          <Input
            id="stripe-key"
            type="password"
            autoComplete="off"
            className="h-11"
            value={stripeKey}
            onChange={(event) => setStripeKey(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11"
            disabled={pending !== null}
            onClick={() => run("stripe", () => send("/api/connections/stripe", "POST", { secret_key: stripeKey }))}
          >
            {pending === "stripe" ? "Checking…" : "Test and save"}
          </Button>
          {connections.stripe.connected ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending !== null}
              onClick={() => run("stripe-off", () => send("/api/connections/stripe", "DELETE"))}
            >
              Disconnect
            </Button>
          ) : null}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          The desk reads the account name so you know which Stripe account is linked. It does not create charges, customers, or payouts. The ledger stays internal.
        </p>
      </section>

      <section className="space-y-3 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
        <header>
          <h2 className="text-lg font-medium">Supabase</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {connections.supabase.connected
              ? `Saved ${connections.supabase.url}. ${connections.supabase.service_role_saved ? "Service role key is stored." : "Anon key only."} The desk still uses the local database.`
              : "Not connected. Save the project URL and keys for the later database switch."}
          </p>
        </header>
        <div className="grid gap-3">
          <div className="space-y-2">
            <Label htmlFor="supabase-url">Project URL</Label>
            <Input id="supabase-url" className="h-11" value={supabaseUrl} onChange={(event) => setSupabaseUrl(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="supabase-anon">Anon key</Label>
            <Input
              id="supabase-anon"
              type="password"
              autoComplete="off"
              className="h-11"
              value={anonKey}
              onChange={(event) => setAnonKey(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="supabase-service">Service role key, optional</Label>
            <Input
              id="supabase-service"
              type="password"
              autoComplete="off"
              className="h-11"
              value={serviceKey}
              onChange={(event) => setServiceKey(event.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11"
            disabled={pending !== null}
            onClick={() =>
              run("supabase", () =>
                send("/api/connections/supabase", "POST", {
                  url: supabaseUrl,
                  anon_key: anonKey,
                  service_role_key: serviceKey,
                }),
              )
            }
          >
            {pending === "supabase" ? "Checking…" : "Test and save"}
          </Button>
          {connections.supabase.connected ? (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={pending !== null}
              onClick={() => run("supabase-off", () => send("/api/connections/supabase", "DELETE"))}
            >
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Health is checked at the project URL. Profiles, opportunities, and the ledger still live in the local file until that switch is built.
        </p>
      </section>
    </div>
  )
}
