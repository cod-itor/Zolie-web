import { Suspense } from "react"
import type { Metadata } from "next"

import { AppSidebarAuto } from "@/components/layout/app-sidebar"
import { MobileNavAuto } from "@/components/layout/mobile-nav"
import { NotFoundState } from "@/components/shared/route-states"

export const metadata: Metadata = { title: "Page not found" }

/**
 * Unknown URL. Rendered inside the same frame as the app (sidebar on desktop, bottom bar on phones —
 * member or guest, whichever the visitor is) so a dead link never drops people onto a bare page.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh bg-background">
      <Suspense fallback={<div className="hidden w-(--sb-flow) shrink-0 md:block" />}>
        <AppSidebarAuto />
      </Suspense>
      <main id="main" className="flex min-w-0 flex-1 items-center justify-center px-4 pt-10 pb-36 md:px-6 md:pb-16">
        <NotFoundState variant="page" />
      </main>
      <Suspense fallback={null}>
        <MobileNavAuto />
      </Suspense>
    </div>
  )
}
