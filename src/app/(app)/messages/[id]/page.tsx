import type { Metadata } from "next"

import { ThreadRoute } from "@/components/messages/thread-route"

export const metadata: Metadata = { title: "Chat" }

export default function ThreadPage() {
  return <ThreadRoute />
}
