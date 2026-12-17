import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehSetup } from "@/components/sneh/sneh-setup"

export const metadata: Metadata = { title: "Set up Sneh" }

export default function SnehSetupPage() {
  return (
    <>
      <MobileHeader title="Set up Sneh" backHref="/sneh" />
      <main className="mx-auto max-w-[640px] px-4 pt-2 pb-12 md:pt-7">
        <Suspense fallback={<div className="h-[600px] animate-pulse rounded-[32px] bg-subtle" />}>
          <SnehSetup />
        </Suspense>
      </main>
    </>
  )
}
