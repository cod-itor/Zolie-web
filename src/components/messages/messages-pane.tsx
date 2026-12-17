"use client"

import { useParams, usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

import { ChatLive } from "./chat-live"
import { ChatSWR } from "./chat-swr"
import { ConversationList, useNoChats } from "./conversation-list"

/** Left pane; hidden on phones while a thread (or requests / new) is open. Also mounts the live chat handler. */
export function MessagesPane() {
  const params = useParams<{ id?: string }>()
  const pathname = usePathname()
  const activeId = params?.id
  // Any sub-route (/messages/<id>, /requests, /new) takes the whole screen on phones
  const subRoute = pathname !== "/messages"
  // No chats yet: on desktop the right pane's "Start a conversation" owns the screen
  const noChats = useNoChats()
  return (
    <div
      className={cn(
        "h-dvh w-full shrink-0 border-line bg-surface pb-24 md:pb-0 lg:w-[380px] lg:border-r",
        subRoute ? "hidden lg:block" : "block",
        noChats && !subRoute && "lg:hidden",
      )}
    >
      <ChatLive />
      <ChatSWR>
        <ConversationList activeId={activeId} />
      </ChatSWR>
    </div>
  )
}
