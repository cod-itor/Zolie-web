import { Suspense } from "react"
import type { Metadata } from "next"

import { InsightsHeader } from "@/components/insights/insights-header"
import { InsightsView } from "@/components/insights/insights-view"
import { InsightsBodySkeleton, InsightsRangeSkeleton } from "@/components/profile/page-skeletons"

export const metadata: Metadata = { title: "Insights" }

export default function InsightsPage() {
  return (
    <>
      <InsightsHeader />
      <main className="relative mx-auto max-w-[1000px] px-4 pt-2 pb-12 md:px-8 md:pt-6">
        <div className="relative">
          <Suspense
            fallback={
              <div className="flex flex-col gap-4">
                <InsightsRangeSkeleton />
                <InsightsBodySkeleton />
              </div>
            }
          >
            <InsightsView />
          </Suspense>
        </div>
      </main>
    </>
  )
}
