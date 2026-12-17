import type { Metadata } from "next"

import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import { SnehMatchesBodySkeleton } from "@/components/events/page-skeletons"
import { SnehGate } from "@/components/sneh/sneh-gate"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehMatches } from "@/components/sneh/sneh-matches"
import { SnehSide } from "@/components/sneh/sneh-side"

export const metadata: Metadata = { title: "Matches · Sneh" }

export default function MatchesPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Matches" km="ការផ្គូផ្គង" />} backHref="/sneh" />
      <PageWithRail rail={<SnehSide />}>
        <SnehHeader active="matches" />
        <SnehGate fallback={<SnehMatchesBodySkeleton />} allow={["paused"]}>
          <SnehMatches />
        </SnehGate>
      </PageWithRail>
    </>
  )
}
