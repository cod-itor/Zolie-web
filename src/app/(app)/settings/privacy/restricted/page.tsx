import type { Metadata } from "next"

import { RestrictedAccounts } from "@/components/settings/account-privacy"

export const metadata: Metadata = { title: "Restricted accounts" }

export default function Page() {
  return <RestrictedAccounts />
}
