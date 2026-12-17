import type { Metadata } from "next"

import { CloseFriends } from "@/components/settings/people-settings"

export const metadata: Metadata = { title: "Close friends" }

export default function CloseFriendsPage() {
  return <CloseFriends />
}
