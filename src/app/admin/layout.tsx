import { Suspense } from "react"
import type { Metadata } from "next"

import { AdminShell } from "@/components/admin/admin-nav"

export const metadata: Metadata = {
  title: { template: "%s · Zolie Trust & Safety", default: "Trust & Safety" },
  robots: { index: false, follow: false },
}

/** Moderator area: only admins (useSession().isAdmin) see it; the API enforces it too (403). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // AdminShell reads the URL (usePathname), which is only known at request time
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  )
}
