import { Suspense } from "react"
import type { Metadata } from "next"

import { ReportQueue } from "@/components/admin/report-queue"
import { Skeleton } from "@/components/ui/skeleton"
import { getReportQueue } from "@/lib/api"

export const metadata: Metadata = { title: "Report queue" }

async function Queue() {
  const { items, pendingTotal, oldestPendingAt } = await getReportQueue()
  return <ReportQueue initial={items} pendingTotal={pendingTotal} oldestPendingAt={oldestPendingAt} />
}

function QueueSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading reports" className="px-4 pt-5 md:px-8 md:pt-7">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="mt-6 h-9 w-[420px] max-w-full rounded-full" />
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <Skeleton className="h-[380px] rounded-[20px]" />
        <Skeleton className="hidden h-[520px] rounded-[24px] lg:block" />
      </div>
    </div>
  )
}

export default function ReportsPage() {
  return (
    <main>
      <Suspense fallback={<QueueSkeleton />}>
        <Queue />
      </Suspense>
    </main>
  )
}
