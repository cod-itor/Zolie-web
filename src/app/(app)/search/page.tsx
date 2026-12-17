import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import { SearchView } from "@/components/search/search-view"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Search" }

export default function SearchPage() {
  return (
    <>
      <MobileHeader title="Search" backHref="/home" />
      <PageWithRail>
        <Suspense fallback={<Skeleton className="h-12 w-full rounded-full" />}>
          <SearchView />
        </Suspense>
      </PageWithRail>
    </>
  )
}
