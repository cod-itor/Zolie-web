import { Suspense } from "react"

import { SettingsNav, SettingsNavAuto } from "@/components/settings/settings-nav"
import { SETTINGS_LAYOUT } from "@/components/settings/settings-shell"

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className={SETTINGS_LAYOUT}>
      <Suspense fallback={<SettingsNav pathname="/settings/x" />}>
        <SettingsNavAuto />
      </Suspense>
      {children}
    </div>
  )
}
