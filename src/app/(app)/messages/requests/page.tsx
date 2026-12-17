import type { Metadata } from "next"

import { RequestsView } from "@/components/messages/requests-view"

export const metadata: Metadata = { title: "Message requests" }

export default function RequestsPage() {
  return <RequestsView />
}
