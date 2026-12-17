import { Suspense } from "react"
import type { Metadata } from "next"

import {
  FooterLinks,
  RightRailSkeleton,
  SearchField,
  SuggestedPanel,
  TrendingPanel,
  UpcomingEventsPanel,
} from "@/components/feed/side-panels"
import { MobileHeader } from "@/components/layout/mobile-header"
import { NotificationsView } from "@/components/notifications/notifications-view"
import { Skeleton } from "@/components/ui/skeleton"
import { getNotifications } from "@/lib/api"

export const metadata: Metadata = { title: "Notifications" }

async function List() {
  return <NotificationsView items={await getNotifications()} />
}

function ListSkeleton() {
  return (
    <div
      className="mt-5 flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-4"
      aria-busy="true"
      aria-label="Loading notifications"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-3/4 rounded-full" />
            <Skeleton className="h-3 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function NotificationsPage() {
  return (
    <>
      <MobileHeader title="Notifications" backHref="/home" />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="min-w-0 flex-1 xl:max-w-[640px]">
          <Suspense fallback={<ListSkeleton />}>
            <List />
          </Suspense>
        </main>
        <aside aria-label="Discover" className="sticky top-7 hidden h-fit w-[344px] shrink-0 flex-col gap-7 xl:flex">
          <SearchField />
          <Suspense fallback={<RightRailSkeleton />}>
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
