import type { Metadata } from "next"

import { CreateStory } from "@/components/stories/create-story"

export const metadata: Metadata = { title: "New story" }

export default function CreateStoryPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background md:p-8">
      <CreateStory />
    </main>
  )
}
