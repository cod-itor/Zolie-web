import { Suspense } from "react"
import type { Metadata } from "next"

import { OpenChat } from "@/components/messages/open-chat"

export const metadata: Metadata = { title: "New message" }

/** /messages/new?user=<userId> opens (or creates) the 1:1 chat with that person. */
export default function NewChatPage() {
  return (
    <Suspense fallback={null}>
      <OpenChat />
    </Suspense>
  )
}
