import { Suspense, ViewTransition } from "react"

import { AppGate } from "@/components/layout/app-gate"
import { AppSidebarAuto } from "@/components/layout/app-sidebar"
import { MobileNavAuto } from "@/components/layout/mobile-nav"
import { SkipLink } from "@/components/layout/skip-link"
import { ChatLive } from "@/components/messages/chat-live"

/**
 * App shell, Facebook-style 3 columns:
 *   left  — collapsible navigation (sticky, own scroll)        components/layout/app-sidebar.tsx
 *   centre — the page (feed column, max 640px)                  pages use <PageWithRail> / <PageColumn>
 *   right — discovery rail (sticky, own scroll, ≥1280px)        components/layout/right-rail.tsx
 * Phones get the floating bottom bar instead of the sidebar.
 * Route changes cross-fade with React <ViewTransition> (View Transitions API; no-op where unsupported).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh bg-background">
      <SkipLink />
      <Suspense fallback={<div className="hidden w-(--sb-flow) shrink-0 md:block" />}>
        <AppSidebarAuto />
      </Suspense>
      <div id="main" className="min-w-0 flex-1 pb-28 md:pb-0">
        <Suspense fallback={null}>
          <AppGate>
            <ViewTransition default="page">{children}</ViewTransition>
          </AppGate>
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <MobileNavAuto />
      </Suspense>
      {/* Live chat events keep inbox caches and unread counts current on every screen */}
      <ChatLive />
    </div>
  )
}
