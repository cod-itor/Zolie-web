import type { Metadata } from "next"

import { DeleteAccount } from "@/components/settings/delete-account"
import { SettingsPage } from "@/components/settings/settings-ui"

export const metadata: Metadata = { title: "Delete account" }

export default function DeletePage() {
  return (
    <SettingsPage title="Delete account">
      <DeleteAccount />
    </SettingsPage>
  )
}
