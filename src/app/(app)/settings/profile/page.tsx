import type { Metadata } from "next"

import { EditProfileForm } from "@/components/settings/edit-profile-form"
import { SettingsPage } from "@/components/settings/settings-ui"
import { getMe } from "@/lib/api"

export const metadata: Metadata = { title: "Edit profile" }

export default async function EditProfilePage() {
  const profile = await getMe()
  return (
    <SettingsPage title="Edit profile">
      <EditProfileForm profile={profile} />
    </SettingsPage>
  )
}
