import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { AgeGate } from "@/components/sneh/age-gate"

export const metadata: Metadata = { title: "Welcome to Sneh" }

export default function SnehWelcomePage() {
  return (
    <>
      <MobileHeader title="Sneh" backHref="/home" />
      <main className="flex min-h-[calc(100dvh-60px)] items-center justify-center px-4 py-10 md:min-h-dvh">
        <AgeGate />
      </main>
    </>
  )
}
