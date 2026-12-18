import { Suspense } from "react"
import { PostDetailBodySkeleton } from "@/components/feed/page-skeletons"
import type { Metadata } from "next"

import { PostDetail } from "@/components/feed/post-detail"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Post" }

export default function PostPage() {
  return (
    <>
      <MobileHeader title={{ en: "Post", km: "ការបង្ហោះ" }} backHref="/home" />
      <main className="mx-auto max-w-[1100px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<PostDetailBodySkeleton />}>
          <PostDetail />
        </Suspense>
      </main>
    </>
  )
}
