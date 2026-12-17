import type { Metadata } from "next"

import { AccountReview } from "@/components/admin/account-review"

export const metadata: Metadata = { title: "Account review" }

export default function AdminUserPage() {
  return (
    <main>
      <AccountReview />
    </main>
  )
}
