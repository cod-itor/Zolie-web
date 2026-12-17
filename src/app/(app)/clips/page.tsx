import { Suspense } from "react"
import type { Metadata } from "next"

import { ClipsFeed } from "@/components/clips/clips-feed"
import { ClipsSkeleton } from "@/components/clips/page-skeletons"

export const metadata: Metadata = { title: "Clips" }

export default function ClipsPage() {
  return (
    <Suspense fallback={<ClipsSkeleton />}>
      <ClipsFeed />
    </Suspense>
  )
}
