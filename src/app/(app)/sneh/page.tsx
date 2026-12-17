import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import { SnehGate } from "@/components/sneh/sneh-gate"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehPicks } from "@/components/sneh/sneh-picks"
import { SnehSide } from "@/components/sneh/sneh-side"

export const metadata: Metadata = { title: "Sneh" }

export default function SnehPage() {
  return (
    <>
      <MobileHeader title="Sneh" backHref="/home" />
      <PageWithRail rail={<SnehSide />}>
        <SnehHeader active="picks" />
        <SnehGate>
          <SnehPicks />
        </SnehGate>
      </PageWithRail>
    </>
  )
}
