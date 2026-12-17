import type { Metadata } from "next"

import { HostEventForm } from "@/components/events/host-event-form"
import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Host an event" }

export default function HostEventPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Host an event" km="រៀបចំព្រឹត្តិការណ៍" />} backHref="/events" />
      <main className="mx-auto max-w-[1040px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <HostEventForm />
      </main>
    </>
  )
}
