import type { Metadata } from "next"

import { BlockedAccounts } from "@/components/settings/people-settings"

export const metadata: Metadata = { title: "Blocked accounts" }

export default function BlockedPage() {
  return <BlockedAccounts />
}
