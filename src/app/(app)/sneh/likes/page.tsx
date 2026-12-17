import type { Metadata } from "next"

import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import { SnehLikesBodySkeleton } from "@/components/events/page-skeletons"
import { SnehGate } from "@/components/sneh/sneh-gate"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehLikes } from "@/components/sneh/sneh-likes"
import { SnehSide } from "@/components/sneh/sneh-side"

export const metadata: Metadata = { title: "Likes you · Sneh" }

export default function LikesPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Likes you" km="ចូលចិត្តអ្នក" />} backHref="/sneh" />
      <PageWithRail rail={<SnehSide />}>
        <SnehHeader active="likes" />
        <SnehGate fallback={<SnehLikesBodySkeleton />}>
          <SnehLikes />
        </SnehGate>
      </PageWithRail>
    </>
  )
}
