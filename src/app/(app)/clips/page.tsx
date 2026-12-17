import { Suspense } from "react"
import type { Metadata } from "next"

import { ClipSkeleton, ClipsFeed } from "@/components/clips/clips-feed"

export const metadata: Metadata = { title: "Clips" }

export default function ClipsPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 md:relative md:mx-auto md:mt-[68px] md:aspect-[9/16] md:h-[min(836px,calc(100dvh-108px))] md:overflow-hidden md:rounded-[28px]">
          <ClipSkeleton />
        </div>
      }
    >
      <ClipsFeed />
    </Suspense>
  )
}
