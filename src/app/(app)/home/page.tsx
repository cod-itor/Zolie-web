import type { Metadata } from "next"

import { Composer } from "@/components/feed/composer"
import { HomeFeed } from "@/components/feed/feed-view"
import { WelcomeCard } from "@/components/feed/first-run"
import { Greeting } from "@/components/feed/greeting"
import { StoriesStrip } from "@/components/feed/stories-strip"
import { MobileHomeHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"

export const metadata: Metadata = { title: "Home" }

export default function HomePage() {
  return (
    <>
      <MobileHomeHeader />
      <PageWithRail>
        <div className="flex flex-col gap-5">
          <div className="hidden md:block">
            <Greeting />
          </div>
          <WelcomeCard />
          {/* Stories sit in the right rail on wide screens */}
          <StoriesStrip className="xl:hidden" />
          <div className="hidden md:block">
            <Composer />
          </div>
          <HomeFeed mode="home" />
        </div>
      </PageWithRail>
    </>
  )
}
