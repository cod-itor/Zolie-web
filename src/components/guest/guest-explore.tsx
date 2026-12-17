"use client"

/**
 * Guest browsing (/guest): public feed (GET /feed/public, no token) inside the same 3-column shell.
 * Signed-in visitors are sent to /home. Every action that needs an account opens the join prompt.
 */
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { HomeFeed } from "@/components/feed/feed-view"
import { GuestGate } from "@/components/guest/guest-gate"
import { GuestMobileHeader, GuestSidebar } from "@/components/guest/guest-shell"
import { GuestMobileNav } from "@/components/layout/mobile-nav"
import { PageWithRail } from "@/components/layout/page-columns"
import { JoinCard } from "@/components/layout/right-rail"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

export function GuestExplore() {
  const { status } = useSession()
  const router = useRouter()
  const { t } = useLocale()
  const pathname = usePathname()
  useEffect(() => {
    if (status === "ready") router.replace("/home")
  }, [status, router])

  return (
    <GuestGate>
      <div className="flex min-h-dvh bg-background">
        <GuestSidebar />
        <div className="min-w-0 flex-1 pb-28 md:pb-0">
          <GuestMobileHeader />
          <PageWithRail>
            <div id="main" className="flex flex-col gap-5">
              <header>
                <h1 className="text-h1 text-foreground">{t({ en: "Explore Zolie", km: "រុករក Zolie" })}</h1>
                <p className="text-body-m text-muted-foreground">
                  {t({ en: "You’re browsing as a guest", km: "អ្នកកំពុងមើលជាភ្ញៀវ" })}
                </p>
              </header>
              <div className="xl:hidden">
                <JoinCard />
              </div>
              <HomeFeed mode="public" />
            </div>
          </PageWithRail>
        </div>
      </div>
      <GuestMobileNav pathname={pathname} />
    </GuestGate>
  )
}
