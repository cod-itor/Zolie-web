import { Suspense } from "react"
import { DiscoverSkeleton, SearchFieldSkeleton } from "@/components/feed/page-skeletons"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import { SearchView } from "@/components/search/search-view"

export const metadata: Metadata = { title: "Search" }

export default function SearchPage() {
  return (
    <>
      <MobileHeader title={{ en: "Search", km: "ស្វែងរក" }} backHref="/home" />
      <PageWithRail>
        <Suspense
          fallback={
            <>
              <SearchFieldSkeleton />
              <DiscoverSkeleton />
            </>
          }
        >
          <SearchView />
        </Suspense>
      </PageWithRail>
    </>
  )
}
