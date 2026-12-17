import type { Metadata } from "next"

import { AccountsList } from "@/components/admin/accounts-list"

export const metadata: Metadata = { title: "Accounts" }

export default function AdminUsersPage() {
  return (
    <main>
      <AccountsList />
    </main>
  )
}
