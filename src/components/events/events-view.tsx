"use client"

/**
 * "What’s on": GET /events (public; guests too) with filters → from/to (When), category, placeId
 * (places from GET /places/popular), cursor paging with infinite scroll, first-load stagger,
 * optimistic RSVPs written straight into the loaded pages.
 */
import { memo, useCallback, useDeferredValue, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { CalendarDays, CalendarSearch, Check, ChevronDown, MapPin, Plus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { getNow } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { EventCategory, EventResponse, PlaceResponse } from "@/types/api"

import { EventCard } from "./event-card"
import { EventsGridSkeleton } from "./page-skeletons"
import { useEventsLive } from "./use-events-live"
import { CATEGORIES, WHEN, eventDate, eventsListKey, placeName, whenRange, type When } from "./event-utils"

export function EventsView() {
  const { t } = useLocale()
  const [when, setWhen] = useState<When>("upcoming")
  const [category, setCategory] = useState<EventCategory | null>(null)
  const [placeId, setPlaceId] = useState<string | null>(null)
  // One "now" per visit, so the list key (and its pages) stay stable while scrolling
  const [now] = useState(getNow)
  const places = useApi(keys.popularPlaces, () => api.places.popular())
  useEventsLive()
  // The tab/chip updates paint at once; the list re-renders for the new filter in the background
  // (interruptible), so a click never waits on rendering a dozen cards.
  const listWhen = useDeferredValue(when)
  const listCategory = useDeferredValue(category)
  const listPlace = useDeferredValue(placeId)
  const deferring = listWhen !== when || listCategory !== category || listPlace !== placeId

  const list = useCursorList(
    eventsListKey({ when: listWhen, category: listCategory, placeId: listPlace }),
    (cursor) =>
      api.events.list({
        ...whenRange(listWhen, now),
        category: listCategory ?? undefined,
        placeId: listPlace ?? undefined,
        cursor,
        limit: 12,
      }),
    // Fresh RSVP counts every 5 min while the tab is visible (SWR pauses polling when hidden)
    { refreshInterval: 300_000 },
  )
  // Switching filters keeps the previous list on screen (keepPreviousData) until the new one arrives
  const switching = deferring || (list.isLoading && list.items.length > 0)
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  // Stable callback, so an RSVP re-renders only the card that changed (EventCard is memoized)
  const listRef = useRef(list)
  useEffect(() => {
    listRef.current = list
  })
  const replace = useCallback(
    (e: EventResponse) => listRef.current.update((items) => items.map((x) => (x.id === e.id ? e : x))),
    [],
  )
  const filtered = when !== "upcoming" || !!category || !!placeId
  // Filters only when there’s something to filter (or a filter is already on)
  const showFilters = filtered || list.isLoading || list.items.length > 0
  // Nothing on at all: the empty state’s CTA is the only “Host an event” on the page
  const nothingOn = !filtered && !list.isLoading && !list.error && list.items.length === 0

  return (
    <>
      <EventsFilters
        when={when}
        category={category}
        placeId={placeId}
        onWhen={setWhen}
        onCategory={setCategory}
        onPlace={setPlaceId}
        places={places.data}
        showFilters={showFilters}
        nothingOn={nothingOn}
      />

      {list.isLoading && list.items.length === 0 ? (
        <EventsGridSkeleton />
      ) : list.error && list.items.length === 0 ? (
        <InlineError className="mt-5" error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <div className="mt-5 animate-fade-in rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<CalendarSearch />}
            title={t({ en: "Nothing on yet", km: "មិនទាន់មានព្រឹត្តិការណ៍" })}
            description={
              filtered
                ? t({
                    en: "Try another day, category or place — or host something yourself.",
                    km: "សាកល្បងថ្ងៃ ប្រភេទ ឬទីកន្លែងផ្សេង — ឬរៀបចំព្រឹត្តិការណ៍ដោយខ្លួនឯង។",
                  })
                : t({
                    en: "Be the first: host a market, meetup or concert and let people RSVP.",
                    km: "ក្លាយជាអ្នកដំបូង៖ រៀបចំផ្សារ ការជួបជុំ ឬការប្រគុំតន្ត្រី។",
                  })
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  className="press"
                  onClick={() => {
                    setWhen("upcoming")
                    setCategory(null)
                    setPlaceId(null)
                  }}
                >
                  {t({ en: "Clear filters", km: "សម្អាតតម្រង" })}
                </Button>
              ) : (
                <Button asChild className="press">
                  <Link href="/events/new">
                    <Plus /> {t({ en: "Host an event", km: "រៀបចំព្រឹត្តិការណ៍" })}
                  </Link>
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          <ul
            className={cn(
              "mt-5 grid gap-4 transition-opacity duration-standard sm:grid-cols-2",
              switching && "pointer-events-none opacity-60",
            )}
            aria-busy={switching || undefined}
            data-guest-ok
          >
            {list.items.map((e, i) => (
              <li key={e.id} className="[contain-intrinsic-size:auto_400px] [content-visibility:auto]">
                <EventCard
                  event={e}
                  priority={i < 2}
                  onChange={replace}
                  style={staggerStyle(i, firstLoad)}
                  className={firstLoad ? "animate-enter stagger" : undefined}
                />
              </li>
            ))}
          </ul>
          <ListFooter
            list={list}
            skeleton={<EventsGridSkeleton count={2} className="mt-4" />}
            endLabel={t({ en: "That’s everything coming up", km: "នេះជាព្រឹត្តិការណ៍ទាំងអស់" })}
          />
        </>
      )}
    </>
  )
}

/**
 * Header + filters, memoized: list updates (RSVPs, pages, polling) never re-render the dropdowns and chips,
 * and a chip tap re-renders only this row (the list follows via useDeferredValue).
 */
const EventsFilters = memo(function EventsFilters({
  when,
  category,
  placeId,
  onWhen: setWhen,
  onCategory: setCategory,
  onPlace: setPlaceId,
  places,
  showFilters,
  nothingOn,
}: {
  when: When
  category: EventCategory | null
  placeId: string | null
  onWhen: (w: When) => void
  onCategory: (c: EventCategory | null) => void
  onPlace: (p: string | null) => void
  places: PlaceResponse[] | undefined
  showFilters: boolean
  nothingOn: boolean
}) {
  const { t, locale } = useLocale()
  const place = places?.find((p) => p.id === placeId)
  return (
    <>
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <h1 lang={locale} className="hidden text-h1 md:block">
            {t({ en: "What’s on", km: "មានអ្វីកើតឡើង" })}
          </h1>
          <p lang={locale} className="text-body-s text-muted-foreground">
            {t({ en: "Festivals, food and music around Cambodia", km: "ពិធីបុណ្យ អាហារ និងតន្ត្រីនៅជុំវិញកម្ពុជា" })}
          </p>
        </div>
        {!nothingOn && (
          <Button asChild className="press" lang={locale}>
            <Link href="/events/new">
              <Plus /> {t({ en: "Host an event", km: "រៀបចំព្រឹត្តិការណ៍" })}
            </Link>
          </Button>
        )}
      </div>

      {showFilters && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 press md:h-10" lang={locale}>
                <MapPin /> {place ? placeName(place, locale) : t({ en: "All of Cambodia", km: "ទូទាំងកម្ពុជា" })}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={placeId ?? "all"}
                onValueChange={(v) => setPlaceId(v === "all" ? null : v)}
              >
                <DropdownMenuRadioItem value="all" lang={locale}>
                  {t({ en: "All of Cambodia", km: "ទូទាំងកម្ពុជា" })}
                </DropdownMenuRadioItem>
                {places?.map((p) => (
                  <DropdownMenuRadioItem key={p.id} value={p.id} lang={locale}>
                    {placeName(p, locale)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 press md:h-10" lang={locale}>
                <CalendarDays /> {t(WHEN.find((w) => w.id === when)!.label)}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value={when} onValueChange={(v) => setWhen(v as When)}>
                {WHEN.map((w) => (
                  <DropdownMenuRadioItem key={w.id} value={w.id} lang={locale}>
                    {t(w.label)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {showFilters && (
        <div
          role="radiogroup"
          aria-label={t({ en: "Category", km: "ប្រភេទ" })}
          className="-mx-4 mt-3 scrollbar-none flex scroll-px-4 gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-56px),transparent)] px-4"
        >
          {CATEGORIES.map((c) => {
            const on = category === c.id
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                lang={locale}
                aria-checked={on}
                onClick={() => setCategory(on ? null : c.id)}
                className={cn(
                  "flex h-11 shrink-0 press items-center gap-2 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus md:h-9",
                  on
                    ? "border-primary/50 bg-brand-soft text-on-soft"
                    : "border-line-default bg-surface hover:bg-subtle",
                )}
              >
                <span aria-hidden="true">{c.emoji}</span> {t(c.label)}
                {on && <Check className="size-4 animate-pop" />}
              </button>
            )
          })}
        </div>
      )}
    </>
  )
})

/** Right rail on /events: my RSVPs among upcoming events + a hosting call to action. */
export function EventsRail() {
  const { t, locale } = useLocale()
  const [now] = useState(getNow)
  const list = useCursorList(
    eventsListKey({ when: "upcoming", category: null, placeId: null }),
    (cursor) => api.events.list({ ...whenRange("upcoming", now), cursor, limit: 12 }),
    { refreshInterval: 300_000 },
  )
  const mine = list.items.filter((e) => e.myRsvp || e.isMine).slice(0, 4)
  // When nothing is on, the list’s empty state carries the only “Host an event”
  const nothingOn = !list.isLoading && !list.error && list.items.length === 0
  return (
    <>
      {mine.length > 0 && (
        <section aria-labelledby="your-events" className="flex animate-fade-in flex-col gap-3">
          <h2 id="your-events" lang={locale} className="text-title-l">
            {t({ en: "Your events", km: "ព្រឹត្តិការណ៍របស់អ្នក" })}
          </h2>
          <ul className="flex flex-col gap-2" data-guest-ok>
            {mine.map((e) => (
              <li key={e.id}>
                <MiniEventRow event={e} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {!nothingOn && (
        <section className="rounded-[24px] border border-line bg-brand-soft p-5">
          <h2 lang={locale} className="text-title-l text-on-soft">
            {t({ en: "Hosting something?", km: "កំពុងរៀបចំអ្វីមួយ?" })}
          </h2>
          <p lang={locale} className="mt-1 text-body-s text-muted-foreground">
            {t({
              en: "Markets, meetups, concerts — post it and let people RSVP.",
              km: "ផ្សារ ការជួបជុំ ការប្រគុំតន្ត្រី — បង្ហោះវា ហើយឱ្យមនុស្សឆ្លើយតប។",
            })}
          </p>
          <Button variant="outline" size="sm" className="mt-4 press" asChild>
            <Link href="/events/new">
              <Plus /> {t({ en: "Host an event", km: "រៀបចំព្រឹត្តិការណ៍" })}
            </Link>
          </Button>
        </section>
      )}
    </>
  )
}

function MiniEventRow({ event }: { event: EventResponse }) {
  const { t, locale } = useLocale()
  const d = eventDate(event.startsAt, locale)
  return (
    <Link
      href={`/events/${event.id}`}
      className="flex items-center gap-3 rounded-[16px] p-2 outline-none hover:bg-subtle focus-visible:shadow-focus"
    >
      <span className="flex w-11 shrink-0 flex-col items-center rounded-[12px] bg-brand-soft py-1 leading-none text-on-soft">
        <span lang={locale} className="text-[10px] font-bold tracking-[0.08em]">
          {d.month}
        </span>
        <span className="text-[18px] leading-6 font-extrabold">{d.day}</span>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-title-s">{event.title}</span>
        <span lang={locale} className="block text-caption text-faint">
          {event.isMine
            ? t({ en: "You’re hosting", km: "អ្នកជាម្ចាស់" })
            : event.myRsvp === "going"
              ? t({ en: "Going", km: "នឹងទៅ" })
              : t({ en: "Interested", km: "ចាប់អារម្មណ៍" })}
        </span>
      </span>
    </Link>
  )
}
