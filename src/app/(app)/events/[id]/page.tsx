import type { Metadata } from "next"

import { EventDetail } from "@/components/events/event-detail"
import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Event" }

export default function EventPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Event" km="ព្រឹត្តិការណ៍" />} backHref="/events" />
      <main className="mx-auto max-w-[960px] px-4 pt-2 pb-36 md:px-8 md:pt-7 lg:pb-12">
        <EventDetail />
      </main>
    </>
  )
}
