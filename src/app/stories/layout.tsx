import { Suspense } from "react"

import { StoriesGate } from "@/components/stories/stories-gate"

/** Full-screen stories (no app shell); signed-in only. */
export default function StoriesLayout({ children }: LayoutProps<"/stories">) {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-ink" />}>
      <StoriesGate>{children}</StoriesGate>
    </Suspense>
  )
}
