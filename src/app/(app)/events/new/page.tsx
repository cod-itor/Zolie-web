import type { Metadata } from "next"

import { HostEventForm } from "@/components/events/host-event-form"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "Host an event" }

export default function HostEventPage() {
  return (
    <>
      <MobileHeader title="Host an event" backHref="/events" />
      <main className="mx-auto max-w-[1040px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <HostEventForm />
      </main>
    </>
  )
}
