import { Suspense } from "react"

import { SettingsNav, SettingsNavAuto } from "@/components/settings/settings-nav"

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-6 px-4 pt-4 pb-16 md:flex-row md:gap-6 md:px-6 md:pt-7 xl:gap-8">
      <Suspense fallback={<SettingsNav pathname="/settings/x" />}>
        <SettingsNavAuto />
      </Suspense>
      {children}
    </div>
  )
}
