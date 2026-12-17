"use client"

import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import type { ConversationResponse } from "@/types/api"

import { ConversationList } from "./conversation-list"

/** Left pane; hidden on phones while a thread is open. */
export function MessagesPane({ conversations }: { conversations: ConversationResponse[] }) {
  const pathname = usePathname()
  const activeId = pathname.split("/")[2]
  return (
    <div
      className={cn(
        "h-dvh w-full shrink-0 border-r border-line bg-surface pb-24 md:pb-0 lg:w-[380px]",
        activeId ? "hidden lg:block" : "block",
      )}
    >
      <ConversationList conversations={conversations} activeId={activeId} />
    </div>
  )
}
