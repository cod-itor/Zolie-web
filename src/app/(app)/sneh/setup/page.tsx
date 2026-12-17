import { Suspense } from "react"
import type { Metadata } from "next"

import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehGate } from "@/components/sneh/sneh-gate"
import { SnehSetup } from "@/components/sneh/sneh-setup"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = { title: "Set up Sneh" }

export default function SnehSetupPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Sneh profile" km="ប្រវត្តិរូបស្នេហ៍" />} backHref="/sneh/profile" />
      <main className="mx-auto max-w-[720px] px-4 pt-2 pb-12 md:pt-7">
        <SnehGate allow={["no_profile", "paused", "off"]}>
          <Suspense fallback={<Skeleton className="h-[600px] rounded-[32px]" />}>
            <SnehSetup />
          </Suspense>
        </SnehGate>
      </main>
    </>
  )
}
