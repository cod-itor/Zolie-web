import type { Metadata } from "next"

import { EventsRail, EventsView } from "@/components/events/events-view"
import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"

export const metadata: Metadata = { title: "Events" }

export default function EventsPage() {
  return (
    <>
      <MobileHeader title={<Tr en="What’s on" km="មានអ្វីកើតឡើង" />} backHref="/home" />
      <PageWithRail rail={<EventsRail />}>
        <EventsView />
      </PageWithRail>
    </>
  )
}
