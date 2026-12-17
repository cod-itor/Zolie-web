import { Suspense } from "react"

import { StoryViewerSkeleton } from "@/components/clips/page-skeletons"
import { StoriesGate } from "@/components/stories/stories-gate"

/** Full-screen stories (no app shell); signed-in only. */
export default function StoriesLayout({ children }: LayoutProps<"/stories">) {
  return (
    <Suspense fallback={<StoryViewerSkeleton />}>
      <StoriesGate>{children}</StoriesGate>
    </Suspense>
  )
}
