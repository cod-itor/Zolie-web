"use client"

import { useParams } from "next/navigation"

import { BubbleMenuHost } from "./chat-bubble"
import { ChatSWR } from "./chat-swr"
import { Thread } from "./thread"

/** Reads the id on the client so the thread remounts fresh per conversation. */
export function ThreadRoute() {
  const { id } = useParams<{ id: string }>()
  return (
    <ChatSWR>
      <BubbleMenuHost>
        <Thread key={id} id={id} />
      </BubbleMenuHost>
    </ChatSWR>
  )
}
