import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CommentList } from "@/components/feed/comments"
import { PostCard } from "@/components/feed/post-card"
import { PostCardSkeleton } from "@/components/feed/skeletons"
import { MobileHeader } from "@/components/layout/mobile-header"
import { getComments, getPost } from "@/lib/api"

export const metadata: Metadata = { title: "Post" }

async function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [post, comments] = await Promise.all([getPost(id), getComments(id)])
  if (!post) notFound()
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <PostCard post={post} priority />
      <section
        aria-labelledby="comments-h"
        className="rounded-[24px] border border-line bg-surface p-5 lg:sticky lg:top-7"
      >
        <h2 id="comments-h" className="mb-4 text-title-l">
          Comments · {post.commentCount}
        </h2>
        <CommentList comments={comments} />
      </section>
    </div>
  )
}

export default function PostPage({ params }: PageProps<"/post/[id]">) {
  return (
    <>
      <MobileHeader title="Post" backHref="/home" />
      <main className="mx-auto max-w-[1100px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<PostCardSkeleton />}>
          <PostDetail params={params} />
        </Suspense>
      </main>
    </>
  )
}
