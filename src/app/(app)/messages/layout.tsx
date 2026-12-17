import { Suspense } from "react"

import { MessagesPane } from "@/components/messages/messages-pane"
import { Skeleton } from "@/components/ui/skeleton"
import { getConversations } from "@/lib/api"

async function Pane() {
  const conversations = await getConversations()
  return <MessagesPane conversations={conversations} />
}

function PaneSkeleton() {
  return (
    <div
      className="hidden h-dvh w-[380px] shrink-0 flex-col gap-4 border-r border-line bg-surface p-5 lg:flex"
      aria-busy="true"
    >
      <Skeleton className="h-9 w-40 rounded-full" />
      <Skeleton className="h-11 w-full rounded-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-32 rounded-full" />
            <Skeleton className="h-3 w-48 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function MessagesLayout({ children }: LayoutProps<"/messages">) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <Suspense fallback={<PaneSkeleton />}>
        <Pane />
      </Suspense>
      {children}
    </div>
  )
}
