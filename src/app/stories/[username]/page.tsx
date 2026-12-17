import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { StoryViewer } from "@/components/stories/story-viewer"
import { getStories } from "@/lib/api"

export const metadata: Metadata = { title: "Stories" }

async function Viewer({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const stories = await getStories()
  const index = stories.findIndex((s) => s.author.username === decodeURIComponent(username))
  if (index < 0) notFound()
  return <StoryViewer stories={stories} startIndex={index} />
}

export default function StoryPage({ params }: PageProps<"/stories/[username]">) {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-ink" />}>
      <Viewer params={params} />
    </Suspense>
  )
}
