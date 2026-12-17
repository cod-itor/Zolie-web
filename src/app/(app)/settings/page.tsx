import type { Metadata } from "next"

import { AccountSettings } from "@/components/settings/account-settings"

export const metadata: Metadata = { title: "Settings" }

/** Phones: the list in the layout is the page. Desktop: show Account next to the nav. */
export default function SettingsIndex() {
  return (
    <div className="hidden min-w-0 flex-1 md:block">
      <AccountSettings />
    </div>
  )
}
