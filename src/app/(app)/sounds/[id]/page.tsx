import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SoundView } from "@/components/search/sound-view"

export const metadata: Metadata = { title: "Sound" }

export default function SoundPage() {
  return (
    <>
      <MobileHeader title="Sound" backHref="/clips" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<div className="h-[230px] rounded-[28px] bg-subtle" />}>
          <SoundView />
        </Suspense>
      </main>
    </>
  )
}
