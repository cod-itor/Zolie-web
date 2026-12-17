import type { Metadata } from "next"

import { Appearance } from "@/components/settings/appearance"
import { SettingsPage } from "@/components/settings/settings-ui"

export const metadata: Metadata = { title: "Language & theme" }

export default function LanguagePage() {
  return (
    <SettingsPage title="Language & theme">
      <Appearance />
    </SettingsPage>
  )
}
