import { Suspense } from "react"
import { TagBodySkeleton } from "@/components/feed/page-skeletons"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { TagView } from "@/components/search/tag-view"

export const metadata: Metadata = { title: "Hashtag" }

export default function TagPage() {
  return (
    <>
      <MobileHeader title={{ en: "Hashtag", km: "ហាសថេក" }} backHref="/search" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<TagBodySkeleton />}>
          <TagView />
        </Suspense>
      </main>
    </>
  )
}
