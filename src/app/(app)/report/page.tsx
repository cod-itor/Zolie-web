import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { ReportPageCard } from "@/components/report/report-page-card"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Report" }

export default function ReportPage() {
  return (
    <>
      <MobileHeader title="Report" backHref="/home" />
      <main className="px-4 pt-4 pb-16 md:px-8 md:pt-16">
        <Suspense fallback={<Skeleton className="mx-auto h-[620px] w-full max-w-[480px] rounded-[28px]" />}>
          <ReportPageCard />
        </Suspense>
      </main>
    </>
  )
}
