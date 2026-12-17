import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Thread } from "@/components/messages/thread"
import { getConversations, getMessages } from "@/lib/api"

export const metadata: Metadata = { title: "Chat" }

async function ThreadLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [conversations, messages] = await Promise.all([getConversations(), getMessages(id)])
  const conversation = conversations.find((c) => c.id === id)
  if (!conversation) notFound()
  const initial = messages.length
    ? messages
    : [
        {
          id: "first",
          conversationId: id,
          sender: conversation.participants[0],
          type: "TEXT" as const,
          text: conversation.lastMessage.replace(/^You: |^\w+: /, ""),
          createdAt: conversation.lastMessageAt,
          status: "SEEN" as const,
        },
      ]
  return <Thread key={id} conversation={conversation} initial={initial} />
}

export default function ThreadPage({ params }: PageProps<"/messages/[id]">) {
  return (
    <Suspense fallback={<div className="flex-1 animate-pulse bg-subtle/40" />}>
      <ThreadLoader params={params} />
    </Suspense>
  )
}
