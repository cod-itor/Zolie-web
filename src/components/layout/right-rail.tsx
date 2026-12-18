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
  RailGate,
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
  const onSearch = pathname.startsWith("/search")
  // The panels below the search pill appear together once their data has settled (RailGate) — no jumps.
  if (status !== "ready") {
    return (
      <>
        <JoinCard />
        <RailGate ids={["events"]} className="flex flex-col gap-6">
          <UpcomingEventsPanel />
          <FooterLinks />
        </RailGate>
      </>
    )
  }
  const ids = [...(stories ? ["stories"] : []), ...(onSearch ? [] : ["suggested", "trending"]), "contacts", "events"]
  return (
    <>
      {/* The search page has its own search box; room on the right for the fixed notifications bell */}
      {!onSearch && (
        <div className="pr-14">
          <SearchField />
        </div>
      )}
      <RailGate key={ids.join(",")} ids={ids} className="flex flex-col gap-6">
        {stories && <StoriesPanel />}
        {/* Search lists people and trending tags in its own column */}
        {!onSearch && <SuggestedPanel />}
        <ContactsPanel />
        {!onSearch && <TrendingPanel />}
        <UpcomingEventsPanel />
        <FooterLinks />
      </RailGate>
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
