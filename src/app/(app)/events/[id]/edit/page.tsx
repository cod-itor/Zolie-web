import type { Metadata } from "next"

import { EditEventView } from "@/components/events/host-event-form"
import { Tr } from "@/components/events/tr"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Edit event" }

export default function EditEventPage() {
  return (
    <>
      <MobileHeader title={<Tr en="Edit event" km="កែព្រឹត្តិការណ៍" />} backHref="/events" />
      <main className="mx-auto max-w-[1040px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <EditEventView />
      </main>
    </>
  )
}
