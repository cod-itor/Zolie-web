"use client"

/**
 * /place/[id]: GET /places/{id} (names, type, post and save counts, coordinates) with Save / Unsave
 * (PUT/DELETE /places/{id}/save), posts at the place (GET /places/{id}/posts) and events there
 * (GET /events?placeId=). All readable by guests; saving needs an account.
 */
import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useSWRConfig } from "swr"
import { Bookmark, MapPin, MapPinOff, Navigation, Send } from "lucide-react"
import { cn } from "@/lib/utils"

import { EventCard, EventCardSkeleton } from "@/components/events/event-card"
import { PlaceBodySkeleton } from "@/components/feed/page-skeletons"
import { ShareDialog } from "@/components/feed/share-dialog"
import { useAuthGate } from "@/components/guest/auth-gate"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api, hasCode } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { optimistic } from "@/lib/api/optimistic"
import { compactNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { EventResponse, PlaceDetailResponse, PlaceResponse, PlaceType, PostResponse } from "@/types/api"

import { GridEmpty, GridSkeleton, PostGrid, TabsRow } from "./collection-header"

const TYPE_LABEL: Record<PlaceType, Copy> = {
  province: { en: "Province", km: "ខេត្ត" },
  city: { en: "City", km: "ទីក្រុង" },
  district: { en: "District", km: "ស្រុក" },
  landmark: { en: "Landmark", km: "តំបន់ល្បី" },
  venue: { en: "Venue", km: "ទីកន្លែង" },
}

type Tab = "posts" | "events"

/** Google Maps link: exact coordinates when the place has them, else a name search. */
export function mapsHref(p: Pick<PlaceDetailResponse, "latitude" | "longitude" | "nameEn">) {
  return p.latitude !== null && p.longitude !== null
    ? `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`
    : `https://www.google.com/maps/search/${encodeURIComponent(`${p.nameEn} Cambodia`)}`
}

export function PlaceView() {
  const { id } = useParams<{ id: string }>()
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const gate = useAuthGate()
  const [tab, setTab] = useState<Tab>("posts")
  const key = ["place", id] as const
  const { data: place, error, isLoading, mutate: refresh } = useApi(key, () => api.places.get(id))

  if (isLoading && !place) return <PlaceBodySkeleton />
  if (error && !place) {
    if (hasCode(error, "NOT_FOUND")) {
      return (
        <div className="animate-fade-in rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<MapPinOff />}
            title={t({ en: "We couldn’t find this place", km: "រកមិនឃើញទីកន្លែងនេះទេ" })}
            description={t({ en: "Try searching for it instead.", km: "សូមសាកល្បងស្វែងរកវាជំនួសវិញ។" })}
            action={
              <Button asChild className="press">
                <Link href="/search?type=places">{t({ en: "Search places", km: "ស្វែងរកទីកន្លែង" })}</Link>
              </Button>
            }
          />
        </div>
      )
    }
    return <InlineError error={error} onRetry={() => void refresh()} />
  }
  if (!place) return null

  const set = (next: PlaceDetailResponse) => void mutate(key, next, { revalidate: false })
  async function toggleSave() {
    if (!place || gate({ action: "save" })) return
    const before = place
    const next = !before.savedByMe
    await optimistic({
      apply: () => set({ ...before, savedByMe: next, saveCount: Math.max(0, before.saveCount + (next ? 1 : -1)) }),
      rollback: () => set(before),
      request: () => (next ? api.places.save(before.id) : api.places.unsave(before.id)),
      onSuccess: (res) =>
        set({
          ...before,
          savedByMe: res.saved,
          saveCount: before.saveCount + (res.saved === before.savedByMe ? 0 : res.saved ? 1 : -1),
        }),
      failMessage: t({ en: "Couldn’t update saved places", km: "មិនអាចកែទីកន្លែងដែលបានរក្សាទុកបានទេ" }),
      locale,
    })
  }

  const title = (locale === "km" && place.nameKm) || place.nameEn
  return (
    <>
      <section className="flex animate-enter flex-col gap-4 overflow-hidden rounded-[28px] border border-line bg-surface">
        <div className="relative bg-[linear-gradient(135deg,#0ea5a4,#3b82f6_55%,#7b2ff2)] px-5 pt-14 pb-5 text-white sm:px-6">
          <p lang={locale} className="flex items-center gap-1.5 text-label-m text-white/85">
            <MapPin className="size-4" /> {t(TYPE_LABEL[place.type] ?? TYPE_LABEL.venue)}
            {place.popular ? ` · ${t({ en: "Popular", km: "ពេញនិយម" })}` : ""}
            {" · "}
            {t({
              en: `${compactNumber(place.postCount)} ${place.postCount === 1 ? "post" : "posts"}`,
              km: `${compactNumber(place.postCount)} ការបង្ហោះ`,
            })}
            {place.saveCount > 0 &&
              ` · ${t({
                en: `${compactNumber(place.saveCount)} ${place.saveCount === 1 ? "save" : "saves"}`,
                km: `រក្សាទុក ${compactNumber(place.saveCount)}`,
              })}`}
          </p>
          <h1 className="mt-1 text-display-l">
            {place.nameEn}
            {place.nameKm && (
              <span lang="km" className="ml-3 font-khmer text-km-display">
                {place.nameKm}
              </span>
            )}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 px-5 pb-5 sm:px-6">
          <Button
            onClick={toggleSave}
            variant={place.savedByMe ? "secondary" : "default"}
            aria-pressed={place.savedByMe}
            className="press"
          >
            <Bookmark key={String(place.savedByMe)} className={cn(place.savedByMe && "animate-pop fill-current")} />
            <span lang={locale}>
              {place.savedByMe ? t({ en: "Saved", km: "បានរក្សាទុក" }) : t({ en: "Save", km: "រក្សាទុក" })}
            </span>
          </Button>
          <Button asChild variant="outline" className="press">
            <a href={mapsHref(place)} target="_blank" rel="noreferrer">
              <Navigation /> {t({ en: "Directions", km: "ទិសដៅ" })}
            </a>
          </Button>
          <ShareDialog url={`/place/${place.id}`} title={title}>
            <Button variant="secondary" className="press bg-subtle text-foreground">
              <Send /> {t({ en: "Share", km: "ចែករំលែក" })}
            </Button>
          </ShareDialog>
        </div>
      </section>
      <TabsRow<Tab>
        label={t({ en: "About this place", km: "អំពីទីកន្លែងនេះ" })}
        tabs={[
          { id: "posts", label: { en: "Posts", km: "ការបង្ហោះ" } },
          { id: "events", label: { en: "Events", km: "ព្រឹត្តិការណ៍" } },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "posts" ? <PlacePosts place={place} /> : <PlaceEvents place={place} />}
    </>
  )
}

function PlacePosts({ place }: { place: PlaceResponse }) {
  const list = useCursorList<PostResponse>(["place-posts", place.id], (cursor) =>
    api.places.posts(place.id, { cursor, limit: 18 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0) return <GridEmpty text={{ en: "No posts here yet.", km: "មិនទាន់មានការបង្ហោះនៅទីនេះទេ។" }} />
  return (
    <>
      <PostGrid posts={list.items} firstLoad={firstLoad} />
      <ListFooter list={list} skeleton={<GridSkeleton count={3} />} />
    </>
  )
}

function PlaceEvents({ place }: { place: PlaceResponse }) {
  const list = useCursorList<EventResponse>(["events-place", place.id], (cursor) =>
    api.events.list({ placeId: place.id, cursor, limit: 10 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading)
    return (
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <EventCardSkeleton />
        <EventCardSkeleton />
      </div>
    )
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return <GridEmpty text={{ en: "No upcoming events here.", km: "មិនមានព្រឹត្តិការណ៍នាពេលខាងមុខនៅទីនេះទេ។" }} />
  return (
    <>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {list.items.map((e, i) => (
          <li key={e.id} style={staggerStyle(i, firstLoad)} className={firstLoad ? "animate-enter stagger" : undefined}>
            <EventCard
              event={e}
              onChange={(next: EventResponse) =>
                list.update((items) => items.map((x) => (x.id === next.id ? next : x)))
              }
            />
          </li>
        ))}
      </ul>
      <ListFooter list={list} />
    </>
  )
}
