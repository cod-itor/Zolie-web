"use client"

/**
 * Shared right rail (≥1280px): search, stories, contacts, trending, upcoming events, footer.
 * Guests see a join card + public events only (stories, chats and trending need an account).
 */
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  ContactsPanel,
  FooterLinks,
  SearchField,
  StoriesPanel,
  SuggestedPanel,
  TrendingPanel,
  UpcomingEventsPanel,
} from "@/components/feed/side-panels"
import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

export function RightRail({ stories = true }: { stories?: boolean }) {
  const { status } = useSession()
  const pathname = usePathname()
  if (status !== "ready") {
    return (
      <>
        <JoinCard />
        <UpcomingEventsPanel />
        <FooterLinks />
      </>
    )
  }
  return (
    <>
      {/* The search page has its own search box */}
      {/* room on the right for the fixed notifications bell */}
      {!pathname.startsWith("/search") && (
        <div className="pr-14">
          <SearchField />
        </div>
      )}
      {stories && <StoriesPanel />}
      {/* Search lists people in its own column */}
      {!pathname.startsWith("/search") && <SuggestedPanel />}
      <ContactsPanel />
      {/* Search shows trending in its own column */}
      {!pathname.startsWith("/search") && <TrendingPanel />}
      <UpcomingEventsPanel />
      <FooterLinks />
    </>
  )
}

export function JoinCard() {
  const { t } = useLocale()
  return (
    <section className="animate-fade-in rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
      <h2 className="text-title-l">{t({ en: "New to Zolie?", km: "ថ្មីនៅ Zolie?" })}</h2>
      <p className="mt-1 text-body-s text-white/85">
        {t({
          en: "Sign up to react, comment, follow and chat.",
          km: "ចុះឈ្មោះដើម្បីប្រតិកម្ម បញ្ចេញមតិ តាមដាន និងជជែក។",
        })}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="white" className="press" asChild>
          <Link href="/signup">{t({ en: "Sign up", km: "ចុះឈ្មោះ" })}</Link>
        </Button>
        <Button variant="glass" className="press" asChild>
          <Link href="/login">{t({ en: "Log in", km: "ចូល" })}</Link>
        </Button>
      </div>
    </section>
  )
}
