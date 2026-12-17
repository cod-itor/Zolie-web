import type { Metadata } from "next"

import { ActionsLog } from "@/components/admin/actions-log"

export const metadata: Metadata = { title: "Actions log" }

export default function AdminActionsPage() {
  return (
    <main>
      <ActionsLog />
    </main>
  )
}
