import type { Metadata } from "next"

import { MutedAccounts } from "@/components/settings/account-privacy"

export const metadata: Metadata = { title: "Muted accounts" }

export default function Page() {
  return <MutedAccounts />
}
