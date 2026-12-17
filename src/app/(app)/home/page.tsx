import { Suspense } from "react"
import type { Metadata } from "next"

import { Composer } from "@/components/feed/composer"
import { FeedView } from "@/components/feed/feed-view"
import { Greeting } from "@/components/feed/greeting"
import {
  FooterLinks,
  RightRailSkeleton,
  SearchField,
  StoriesPanel,
  SuggestedPanel,
  TrendingPanel,
  UpcomingEventsPanel,
} from "@/components/feed/side-panels"
import { StoriesStrip } from "@/components/feed/stories-strip"
import { PostCardSkeleton } from "@/components/feed/skeletons"
import { MobileHomeHeader } from "@/components/layout/mobile-header"
import { getFeed, getStories } from "@/lib/api"
import { me } from "@/mocks/users"

export const metadata: Metadata = { title: "Home" }

async function Feed() {
  const [posts, stories] = await Promise.all([getFeed(), getStories()])
  const storyAuthors = stories.filter((s) => !s.seen).map((s) => s.author.username)
  return <FeedView posts={posts} storyAuthors={storyAuthors} />
}

export default function HomePage() {
  return (
    <>
      <MobileHomeHeader />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="flex min-w-0 flex-1 flex-col gap-5 xl:max-w-[640px]">
          <div className="hidden md:block">
            <Greeting firstName={me.displayName.split(" ")[0]} />
          </div>
          <Suspense fallback={<div className="h-[106px]" />}>
            <StoriesStrip className="xl:hidden" />
          </Suspense>
          <div className="hidden md:block">
            <Composer />
          </div>
          <Suspense fallback={<PostCardSkeleton count={2} />}>
            <Feed />
          </Suspense>
        </main>
        <aside aria-label="Discover" className="sticky top-7 hidden h-fit w-[344px] shrink-0 flex-col gap-7 xl:flex">
          <SearchField />
          <Suspense fallback={<RightRailSkeleton />}>
            <StoriesPanel />
            <SuggestedPanel />
            <TrendingPanel />
            <UpcomingEventsPanel />
          </Suspense>
          <FooterLinks />
        </aside>
      </div>
    </>
  )
}
