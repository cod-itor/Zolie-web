import { Suspense } from "react"

import { AppSidebar, AppSidebarAuto } from "@/components/layout/app-sidebar"
import { MobileNavAuto } from "@/components/layout/mobile-nav"

/** Signed-in app shell: sidebar / rail on desktop + tablet, floating bottom bar on phones. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Suspense fallback={<AppSidebar pathname="" />}>
        <AppSidebarAuto />
      </Suspense>
      <div id="main" className="min-w-0 flex-1 pb-28 md:pb-0">
        {children}
      </div>
      <Suspense fallback={null}>
        <MobileNavAuto />
      </Suspense>
    </div>
  )
}
