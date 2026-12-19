"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import type { AppPreferences, Profile } from "@/lib/types"

function TagEditor({
  label,
  hint,
  value,
  onChange,
  placeholder,
}: {
  label: string
  hint: string
  value: string[]
  onChange: (next: string[]) => void
  placeholder: string
}) {
  const [draft, setDraft] = useState("")

  function add() {
    const next = draft.trim()
    if (!next) return
    if (value.some((item) => item.toLowerCase() === next.toLowerCase())) {
      setDraft("")
      return
    }
    onChange([...value, next])
    setDraft("")
  }

  return (
    <div>
      <Label>{label}</Label>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {value.map((tag) => (
          <button
            key={tag}
            type="button"
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-secondary px-3 text-sm"
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            {tag}
            <span className="text-muted-foreground">Remove</span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <Input
          value={draft}
          placeholder={placeholder}
          className="h-11"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" className="h-11" onClick={add}>
          Add
        </Button>
      </div>
    </div>
  )
}

export function SettingsForm({
  profile,
  preferences,
  anthropicConfigured,
  model,
}: {
  profile: Profile
  preferences: AppPreferences
  anthropicConfigured: boolean
  model: string
}) {
  const router = useRouter()
  const [name, setName] = useState(profile.full_name ?? "")
  const [skills, setSkills] = useState(profile.skills)
  const [niches, setNiches] = useState(profile.target_niches)
  const [notifications, setNotifications] = useState(preferences.notifications)
  const [autoMode, setAutoMode] = useState(preferences.auto_mode ?? false)
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      const profileResponse = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          full_name: name,
          skills,
          target_niches: niches,
        }),
      })
      const profilePayload = (await profileResponse.json()) as { error?: string }
      if (!profileResponse.ok) throw new Error(profilePayload.error || "Could not save profile")

      const prefResponse = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notifications, auto_mode: autoMode }),
      })
      const prefPayload = (await prefResponse.json()) as { error?: string }
      if (!prefResponse.ok) throw new Error(prefPayload.error || "Could not save preferences")

      toast.success("Settings saved")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save")
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      className="grid max-w-2xl gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="full-name">Name</Label>
        <Input
          id="full-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-11"
        />
        <p className="text-xs text-muted-foreground">
          Sample profile. Change anything that does not fit.
        </p>
      </div>
      <TagEditor
        label="Skills"
        hint="Scout uses these on the next run."
        value={skills}
        onChange={setSkills}
        placeholder="Add a skill"
      />
      <TagEditor
        label="Niches"
        hint="Target niches, in your words."
        value={niches}
        onChange={setNiches}
        placeholder="Add a niche"
      />
      <label className="flex min-h-11 items-center justify-between gap-4">
        <span>
          <span className="block text-sm font-medium">Auto-mode</span>
          <span className="text-xs text-muted-foreground">
            Coordinator may draft one product or one outreach note. It still cannot publish, send, or deliver.
          </span>
        </span>
        <Switch checked={autoMode} onCheckedChange={setAutoMode} />
      </label>
      <fieldset className="space-y-4">
        <legend className="text-sm font-medium">Notifications</legend>
        <p className="text-xs text-muted-foreground">
          Stored on this machine. Nothing is emailed in this phase.
        </p>
        {(
          [
            ["scout_alerts", "Scout alerts"],
            ["pipeline_replies", "Pipeline replies"],
            ["weekly_summary", "Weekly summary"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex min-h-11 items-center justify-between gap-4">
            <span className="text-sm">{label}</span>
            <Switch
              checked={notifications[key]}
              onCheckedChange={(checked) =>
                setNotifications((current) => ({ ...current, [key]: checked }))
              }
            />
          </label>
        ))}
      </fieldset>
      <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Anthropic</h2>
        <p className="mt-2 text-sm leading-6">
          {anthropicConfigured
            ? `Claude is connected with ${model}. The next agent run calls Claude, and this server checks the result.`
            : "Claude is not connected. Agents use the local writers, which still follow the brief and the research rules."}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Add or replace the key on <Link href="/connections" className="underline-offset-4 hover:underline">Connections</Link>.
        </p>
      </section>
      <Button type="submit" className="h-11 w-fit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  )
}
