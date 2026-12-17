import { Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Calendar, MapPin, User } from "lucide-react"

import { CATEGORY_LABEL } from "@/components/events/event-card"
import { EventRsvpPanel } from "@/components/events/event-rsvp-panel"
import { MobileHeader } from "@/components/layout/mobile-header"
import { Skeleton } from "@/components/ui/skeleton"
import { getEvent } from "@/lib/api"
import { eventDateParts } from "@/lib/format"

export const metadata: Metadata = { title: "Event" }

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await getEvent(id)
  if (!event) notFound()
  const start = eventDateParts(event.startsAt)
  const end = eventDateParts(event.endsAt)
  return (
    <>
      <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] sm:aspect-[960/380]">
        <Image src={event.coverUrl} alt="" fill priority sizes="960px" className="object-cover" />
      </div>
      <div className="mt-4 flex gap-2">
        <span className="rounded-full bg-sun-soft px-2.5 py-0.5 text-label-s text-warning">
          🎉 {CATEGORY_LABEL[event.category]}
        </span>
        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-label-s text-success">{event.priceText}</span>
      </div>
      <h1 className="mt-3 text-h1 md:text-display-l">{event.title}</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          <ul className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-4">
            {[
              [
                Calendar,
                `${start.weekday === "Sat" ? "Saturday" : start.weekday} ${start.label.split(" ").slice(1).join(" ")}`,
                `${start.time} – ${end.time} · Add to calendar`,
              ],
              [MapPin, event.venueName, `${event.province} · 1.2 km from you`],
              [User, `Hosted by ${event.host.displayName}`, `@${event.host.username} · 24 events`],
            ].map(([Icon, t, s]) => {
              const I = Icon as typeof Calendar
              return (
                <li key={t as string} className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-[12px] bg-brand-soft text-brand-text">
                    <I className="size-5" />
                  </span>
                  <span>
                    <span className="block text-title-s">{t as string}</span>
                    <span className="block text-caption text-faint">{s as string}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <section aria-labelledby="about-h">
            <h2 id="about-h" className="text-title-l">
              About
            </h2>
            <p className="mt-2 text-body-l text-muted-foreground">{event.description}</p>
          </section>
          <a
            href={`https://www.google.com/maps/search/${encodeURIComponent(`${event.venueName} ${event.province}`)}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${event.venueName} in Maps`}
            className="relative block h-[200px] overflow-hidden rounded-[24px] bg-subtle"
          >
            <svg viewBox="0 0 400 200" className="size-full" preserveAspectRatio="none" aria-hidden="true">
              <g stroke="var(--zo-bg-surface)" strokeWidth="8">
                <path d="M0 60H400M0 130H400M80 0V200M180 0V200M330 0V200" />
              </g>
              <path d="M260 0c-30 50 40 80 10 120s20 60 0 80" stroke="#93c5fd" strokeWidth="22" fill="none" />
            </svg>
            <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-surface bg-primary text-white shadow-md">
              <MapPin className="size-5" />
            </span>
          </a>
        </div>
        <EventRsvpPanel event={event} />
      </div>
    </>
  )
}

export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <>
      <MobileHeader title="Event" backHref="/events" />
      <main className="mx-auto max-w-[960px] px-4 pt-2 pb-32 md:px-8 md:pt-7 md:pb-12">
        <Suspense fallback={<Skeleton className="aspect-[960/380] rounded-[28px]" />}>
          <Detail params={params} />
        </Suspense>
        <p className="sr-only">
          <Link href="/events">Back to events</Link>
        </p>
      </main>
    </>
  )
}
