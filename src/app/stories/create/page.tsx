import type { Metadata } from "next"

import { CreateStory } from "@/components/stories/create-story"

export const metadata: Metadata = { title: "New story" }

export default function CreateStoryPage() {
  return (
    <main className="min-h-dvh bg-ink">
      <CreateStory />
    </main>
  )
}
