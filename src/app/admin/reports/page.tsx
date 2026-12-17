import type { Metadata } from "next"

import { ReportQueue } from "@/components/admin/report-queue"

export const metadata: Metadata = { title: "Report queue" }

export default function ReportsPage() {
  return (
    <main>
      <ReportQueue />
    </main>
  )
}
