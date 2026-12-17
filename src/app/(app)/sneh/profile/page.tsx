import type { Metadata } from "next"

import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"
import { PageColumn } from "@/components/layout/page-columns"
import { SnehProfileBodySkeleton } from "@/components/events/page-skeletons"
import { SnehGate } from "@/components/sneh/sneh-gate"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehStatus } from "@/components/sneh/sneh-status"

export const metadata: Metadata = { title: "My dating profile · Sneh" }

export default function SnehProfilePage() {
  return (
    <>
      <MobileHeader title={<Tr en="My dating profile" km="ប្រវត្តិរូបណាត់ជួប" />} backHref="/sneh" />
      <PageColumn width="max-w-[880px]">
        <SnehHeader active="profile" />
        <SnehGate fallback={<SnehProfileBodySkeleton />} allow={["paused", "off"]}>
          <SnehStatus />
        </SnehGate>
      </PageColumn>
    </>
  )
}
