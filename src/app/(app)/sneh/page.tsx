import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehPicks } from "@/components/sneh/sneh-picks"
import { SnehSide } from "@/components/sneh/sneh-side"
import { Skeleton } from "@/components/ui/skeleton"
import { getDatingCards } from "@/lib/api"

export const metadata: Metadata = { title: "Sneh" }

async function Picks() {
  return <SnehPicks cards={await getDatingCards()} />
}

export default function SnehPage() {
  return (
    <>
      <MobileHeader title="Sneh" backHref="/home" />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="min-w-0 flex-1 xl:max-w-[640px]">
          <SnehHeader active="picks" />
          <Suspense fallback={<Skeleton className="mx-auto mt-5 aspect-[460/760] max-w-[460px] rounded-[28px]" />}>
            <Picks />
          </Suspense>
        </main>
        <SnehSide />
      </div>
    </>
  )
}
