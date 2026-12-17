import { Suspense } from "react"
import type { Metadata } from "next"

import { PostDetail } from "@/components/feed/post-detail"
import { PostCardSkeleton } from "@/components/feed/skeletons"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Post" }

export default function PostPage() {
  return (
    <>
      <MobileHeader title="Post" backHref="/home" />
      <main className="mx-auto max-w-[1100px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<PostCardSkeleton />}>
          <PostDetail />
        </Suspense>
      </main>
    </>
  )
}
