import { Suspense } from "react"

import { AppGate } from "@/components/layout/app-gate"
import { AppSidebar, AppSidebarAuto } from "@/components/layout/app-sidebar"
import { MobileNavAuto } from "@/components/layout/mobile-nav"
import { RouteFade } from "@/components/layout/route-fade"
import { GenericPageSkeleton } from "@/components/layout/route-skeleton"
import { SkipLink } from "@/components/layout/skip-link"
import { NotificationsBell } from "@/components/layout/notifications-bell"
import { ChatDock } from "@/components/messages/chat-dock"
import { ChatLive } from "@/components/messages/chat-live"

/**
 * App shell, Facebook-style 3 columns:
 *   left  — collapsible navigation (sticky, own scroll)        components/layout/app-sidebar.tsx
 *   centre — the page (feed column, max 640px)                  pages use <PageWithRail> / <PageColumn>
 *   right — discovery rail (sticky, own scroll, ≥1280px)        components/layout/right-rail.tsx
 * Phones get the floating bottom bar instead of the sidebar.
 * Switching sections only fades the centre column in (RouteFade: 140 ms, opacity + 4 px rise); the shell
 * never animates. Shared-element morphs (post media, story ring, event cover) run only when opening a
 * detail, never on tab navigations (links in the nav carry transitionTypes={["tab"]}).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh bg-background">
      <SkipLink />
      {/* Fallbacks are what a hard reload paints before hydration on dynamic routes (the pathname isn't
          known at prerender): the full sidebar without an active item and a neutral page skeleton —
          never an empty screen. */}
      <Suspense fallback={<AppSidebar pathname="" />}>
        <AppSidebarAuto />
      </Suspense>
      <div id="main" className="min-w-0 flex-1 pb-28 md:pb-0">
        <Suspense fallback={<GenericPageSkeleton />}>
          <AppGate>
            <RouteFade>{children}</RouteFade>
          </AppGate>
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <MobileNavAuto />
      </Suspense>
      {/* Live chat events keep inbox caches and unread counts current on every screen */}
      <ChatLive />
      {/* Top-right notifications bell + dropdown (md+), and Messenger-style docked chat windows (desktop).
          The dock reads the pathname (hidden on /messages) → its own Suspense so dynamic routes still prerender. */}
      <NotificationsBell />
      <Suspense fallback={null}>
        <ChatDock />
      </Suspense>
    </div>
  )
}
