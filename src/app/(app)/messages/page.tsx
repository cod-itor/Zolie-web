import type { Metadata } from "next"

import { NoChatOpen } from "@/components/messages/no-chat-open"

export const metadata: Metadata = { title: "Messages" }

/** Desktop: nothing selected yet. Phones show the list instead. */
export default function MessagesIndex() {
  return <NoChatOpen />
}
