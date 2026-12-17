import { Suspense } from "react"
import type { Metadata } from "next"

import { AdminNav, AdminNavAuto } from "@/components/admin/admin-nav"
import { getReportQueue } from "@/lib/api"

export const metadata: Metadata = {
  title: { template: "%s · Zolie Trust & Safety", default: "Trust & Safety" },
  robots: { index: false, follow: false },
}

/**
 * Moderator area. In a real deployment this whole segment sits behind a role
 * check (ZolieAPI returns 403 for non-moderators) — see README.
 */
async function AdminNavWithCount() {
  const { pendingTotal } = await getReportQueue()
  return <AdminNavAuto pendingCount={pendingTotal} />
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-full bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Suspense fallback={<AdminNav pendingCount={0} pathname="" />}>
        <AdminNavWithCount />
      </Suspense>
      <div id="admin-main" className="min-w-0 flex-1">
        {children}
      </div>
    </div>
  )
}
