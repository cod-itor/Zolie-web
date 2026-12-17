import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { Plus } from "lucide-react"

import { EventsView } from "@/components/events/events-view"
import { EventRow, SearchField } from "@/components/feed/side-panels"
import { MobileHeader } from "@/components/layout/mobile-header"
import { PanelHeader } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getEvents } from "@/lib/api"
import { featuredEvent } from "@/mocks"

export const metadata: Metadata = { title: "Events" }

async function List() {
  return <EventsView events={await getEvents()} featured={featuredEvent} />
}

async function YourEvents() {
  const mine = (await getEvents()).filter((e) => e.myRsvp)
  return (
    <section aria-labelledby="your-events" className="flex flex-col gap-3.5">
      <PanelHeader title={<span id="your-events">Your events</span>} href="/events" action="Calendar" />
      <ul className="flex flex-col gap-3.5">
        {mine.map((e) => (
          <li key={e.id}>
            <EventRow event={e} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function EventsPage() {
  return (
    <>
      <MobileHeader title="Events" backHref="/home" />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="min-w-0 flex-1 xl:max-w-[640px]">
          <Suspense fallback={<Skeleton className="h-[600px] rounded-[28px]" />}>
            <List />
          </Suspense>
        </main>
        <aside aria-label="Your events" className="sticky top-7 hidden h-fit w-[344px] shrink-0 flex-col gap-7 xl:flex">
          <SearchField placeholder="Search events" href="/search?tab=places" />
          <Suspense fallback={<Skeleton className="h-40 rounded-[20px]" />}>
            <YourEvents />
          </Suspense>
          <section className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
            <h2 className="text-title-l">Hosting something?</h2>
            <p className="mt-1 text-body-s text-white/90">Markets, meetups, concerts — post it and let people RSVP.</p>
            <Button variant="white" size="sm" className="mt-4" asChild>
              <Link href="/events/new">
                <Plus /> Host an event
              </Link>
            </Button>
          </section>
        </aside>
      </div>
    </>
  )
}
