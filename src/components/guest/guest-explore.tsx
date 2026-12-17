"use client"

/**
 * Guest browsing (/guest): the public feed (GET /feed/public, no token) inside the normal app shell, so a
 * guest sees the same frame here as on /events, /post or /u (the shell switches the nav to its guest mode,
 * and the app gate wraps the page in <GuestGate> for the join prompts).
 * Members never see this page: while the session restores the gate shows the feed skeleton, and once it's
 * ready they're sent to /home — nothing guest-only is rendered for them in between.
 */
import { useEffect } from "react"
import { useRouter } from "next/navigation"

import { HomeFeed } from "@/components/feed/feed-view"
import { GuestMobileHeader } from "@/components/guest/guest-shell"
import { PageWithRail } from "@/components/layout/page-columns"
import { JoinCard } from "@/components/layout/right-rail"
import { RouteSkeleton } from "@/components/layout/route-skeleton"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

export function GuestExplore() {
  const { status } = useSession()
  const router = useRouter()
  const { t, locale } = useLocale()
  useEffect(() => {
    if (status === "ready") router.replace("/home")
  }, [status, router])

  if (status !== "signed-out") return <RouteSkeleton pathname="/home" />

  return (
    <>
      <GuestMobileHeader />
      <PageWithRail>
        <div className="flex flex-col gap-5">
          <header>
            <h1 lang={locale} className="text-h2 text-foreground md:text-h1">
              {t({ en: "Explore Zolie", km: "រុករក Zolie" })}
            </h1>
            <p lang={locale} className="text-body-m text-muted-foreground">
              {t({
                en: "What people across Cambodia are sharing right now",
                km: "អ្វីដែលមនុស្សទូទាំងកម្ពុជាកំពុងចែករំលែកឥឡូវនេះ",
              })}
            </p>
          </header>
          <div className="xl:hidden">
            <JoinCard />
          </div>
          <HomeFeed mode="public" />
        </div>
      </PageWithRail>
    </>
  )
}
