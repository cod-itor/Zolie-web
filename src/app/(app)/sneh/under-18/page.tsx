import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehUnder18 } from "@/components/sneh/sneh-under-18"

export const metadata: Metadata = { title: "Sneh is 18+" }

export default function SnehUnder18Page() {
  return (
    <>
      <MobileHeader title="Sneh" backHref="/home" />
      <main className="flex min-h-[calc(100dvh-60px)] items-center justify-center px-4 py-10 md:min-h-dvh">
        <SnehUnder18 />
      </main>
    </>
  )
}
