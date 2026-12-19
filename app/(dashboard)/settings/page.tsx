import { PageHeader } from "@/components/page-header"
import { SettingsForm } from "@/components/settings/settings-form"
import { anthropicConfigured, anthropicModel } from "@/lib/llm"
import { getRepository } from "@/lib/db"

export const metadata = { title: "Settings" }

export default async function SettingsPage() {
  const repo = getRepository()
  const [profile, preferences] = await Promise.all([
    repo.getPrimaryProfile(),
    repo.getPreferences(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Profile"
        title="Settings"
        description="Skills and niches change how the next Scout run is ranked. Notification choices stay on this machine."
      />
      <SettingsForm
        profile={profile}
        preferences={preferences}
        anthropicConfigured={anthropicConfigured()}
        model={anthropicModel()}
      />
    </div>
  )
}
