import { Suspense } from "react"
import { PlaceBodySkeleton } from "@/components/feed/page-skeletons"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PlaceView } from "@/components/search/place-view"

export const metadata: Metadata = { title: "Place" }

export default function PlacePage() {
  return (
    <>
      <MobileHeader title={{ en: "Place", km: "ទីកន្លែង" }} backHref="/search?type=places" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<PlaceBodySkeleton />}>
          <PlaceView />
        </Suspense>
      </main>
    </>
  )
}
