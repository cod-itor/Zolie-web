import type { Metadata } from "next"

import { StoryViewer } from "@/components/stories/story-viewer"

export const metadata: Metadata = { title: "Highlight" }

export default async function HighlightPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <StoryViewer highlightId={id} />
}
