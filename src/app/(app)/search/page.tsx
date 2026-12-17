import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SearchView } from "@/components/search/search-view"
import { Skeleton } from "@/components/ui/skeleton"
import { getPlaces, getReels, getTrendingHashtags } from "@/lib/api"

export const metadata: Metadata = { title: "Search" }

async function Results() {
  const [hashtags, places, reels] = await Promise.all([getTrendingHashtags(), getPlaces(), getReels()])
  return <SearchView hashtags={hashtags} places={places} reels={reels} />
}

function SearchSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading search">
      <Skeleton className="h-12 w-full rounded-full" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[72px] rounded-[20px]" />
        ))}
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <>
      <MobileHeader title="Search" backHref="/home" />
      <main className="mx-auto max-w-[880px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<SearchSkeleton />}>
          <Results />
        </Suspense>
      </main>
    </>
  )
}
