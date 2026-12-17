import { Suspense } from "react"
import type { Metadata } from "next"

import { FeedView } from "@/components/feed/feed-view"
import {
  FooterLinks,
  RightRailSkeleton,
  SearchField,
  StoriesPanel,
  SuggestedPanel,
  TrendingPanel,
  UpcomingEventsPanel,
} from "@/components/feed/side-panels"
import { PostCardSkeleton } from "@/components/feed/skeletons"
import { GuestGate } from "@/components/guest/guest-gate"
import { GuestMobileHeader, GuestSidebar, JoinCard } from "@/components/guest/guest-shell"
import { getFeed } from "@/lib/api"

export const metadata: Metadata = {
  title: "Explore",
  description: "See what people across Cambodia are sharing on Zolie — no account needed.",
}

async function PublicFeed() {
  // Guests only see public posts
  const posts = (await getFeed()).filter((p) => p.audience === "PUBLIC")
  return <FeedView posts={posts} />
}

export default function GuestPage() {
  return (
    <GuestGate>
      <div className="flex min-h-dvh bg-canvas">
        <GuestSidebar />
        <div className="min-w-0 flex-1">
          <GuestMobileHeader />
          <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-4 pb-12 md:px-6 md:pt-7 xl:px-10">
            <main id="main" className="flex min-w-0 flex-1 flex-col gap-5 xl:max-w-[640px]">
              <header>
                <h1 className="text-h1 text-foreground">Explore Zolie</h1>
                <p className="text-body-m text-muted-foreground">You’re browsing as a guest · Phnom Penh</p>
              </header>
              <div className="xl:hidden">
                <JoinCard />
              </div>
              <Suspense fallback={<PostCardSkeleton count={2} />}>
                <PublicFeed />
              </Suspense>
            </main>
            <aside
              aria-label="Discover"
              className="sticky top-7 hidden h-fit w-[344px] shrink-0 flex-col gap-7 xl:flex"
            >
              <SearchField />
              <JoinCard />
              <Suspense fallback={<RightRailSkeleton />}>
                <StoriesPanel guest />
                <SuggestedPanel />
                <TrendingPanel />
                <UpcomingEventsPanel />
              </Suspense>
              <FooterLinks />
            </aside>
          </div>
        </div>
      </div>
    </GuestGate>
  )
}
