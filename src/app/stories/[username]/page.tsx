import type { Metadata } from "next"

import { StoryViewer } from "@/components/stories/story-viewer"

export const metadata: Metadata = { title: "Stories" }

export default async function StoryPage({ params }: PageProps<"/stories/[username]">) {
  const { username } = await params
  return <StoryViewer username={decodeURIComponent(username)} />
}
