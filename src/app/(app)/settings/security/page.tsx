import type { Metadata } from "next"

import { SecurityForm } from "@/components/settings/security-form"
import { SettingsPage } from "@/components/settings/settings-ui"

export const metadata: Metadata = { title: "Password & security" }

export default function SecurityPage() {
  return (
    <SettingsPage title="Password & security">
      <SecurityForm />
    </SettingsPage>
  )
}
