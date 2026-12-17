import { Suspense } from "react"
import type { Metadata } from "next"

import { InsightsView, RANGES, RangeTabs } from "@/components/insights/insights-view"
import { MobileHeader } from "@/components/layout/mobile-header"
import { Skeleton } from "@/components/ui/skeleton"
import { getInsights } from "@/lib/api"
import { me } from "@/mocks/users"
import type { InsightsRange } from "@/types/api"

export const metadata: Metadata = { title: "Insights" }

async function Insights({ searchParams }: { searchParams: PageProps<"/insights">["searchParams"] }) {
  const { range: raw } = await searchParams
  const asked = Number(raw)
  const range: InsightsRange = (RANGES as number[]).includes(asked) ? (asked as InsightsRange) : 14
  const data = await getInsights(range)
  return (
    <>
      <RangeTabs value={range} className="mb-4 md:absolute md:top-0 md:right-0 md:mb-0" />
      <InsightsView data={data} />
    </>
  )
}

function InsightsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading insights" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-[320px] rounded-full md:absolute md:top-0 md:right-0" />
      <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[136px] rounded-[24px]" />
        ))}
      </div>
      <Skeleton className="h-[290px] rounded-[24px]" />
      <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
        <Skeleton className="h-[260px] rounded-[24px]" />
        <Skeleton className="h-[260px] rounded-[24px]" />
      </div>
    </div>
  )
}

export default function InsightsPage(props: PageProps<"/insights">) {
  return (
    <>
      <MobileHeader title="Insights" backHref={`/u/${me.username}`} />
      <main className="relative mx-auto max-w-[1000px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <div className="relative">
          <header className="mb-6 hidden md:block">
            <h1 className="text-h1 text-foreground">Insights</h1>
            <p className="text-body-m text-muted-foreground">How your posts and profile did</p>
          </header>
          <Suspense fallback={<InsightsSkeleton />}>
            <Insights searchParams={props.searchParams} />
          </Suspense>
        </div>
      </main>
    </>
  )
}
