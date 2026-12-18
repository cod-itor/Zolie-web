import { Suspense } from "react"
import type { Metadata } from "next"

import { CreatePage } from "@/components/feed/create-page"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "New post" }

export default function Page() {
  return (
    <>
      <MobileHeader title={{ en: "New post", km: "ការបង្ហោះថ្មី" }} backHref="/home" />
      <main className="mx-auto max-w-[680px] px-4 pb-10 md:px-6 md:pt-10">
        <Suspense fallback={null}>
          <CreatePage />
        </Suspense>
      </main>
    </>
  )
}
