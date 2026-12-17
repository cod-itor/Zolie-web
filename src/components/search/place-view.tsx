"use client"

/**
 * /place/[id]?name=…: ZolieAPI has no GET /places/{id} and no "posts at a place" list, so the place
 * is found with GET /places?q=<name> (or the popular list) and matched by id. The page shows the
 * place, events there (GET /events?placeId=) and public posts that mention it (GET /search?type=posts).
 */
import { useState } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { MapPin, MapPinOff, Navigation, Send } from "lucide-react"

import { EventCard, EventCardSkeleton } from "@/components/events/event-card"
import { ShareDialog } from "@/components/feed/share-dialog"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { EventResponse, PlaceResponse, PlaceType, PostResponse } from "@/types/api"

import { GridEmpty, GridSkeleton, PostGrid, TabsRow } from "./collection-header"

const TYPE_LABEL: Record<PlaceType, Copy> = {
  province: { en: "Province", km: "ខេត្ត" },
  city: { en: "City", km: "ទីក្រុង" },
  district: { en: "District", km: "ស្រុក" },
  landmark: { en: "Landmark", km: "តំបន់ល្បី" },
  venue: { en: "Venue", km: "ទីកន្លែង" },
}

type Tab = "posts" | "events"

export function PlaceView() {
  const { id } = useParams<{ id: string }>()
  const name = useSearchParams().get("name")?.trim() ?? ""
  const { t, locale } = useLocale()
  const [tab, setTab] = useState<Tab>("posts")
  const byName = useApi(name ? ["places-search", name] : null, () => api.places.search(name))
  const popular = useApi(keys.popularPlaces, () => api.places.popular())
  const place: PlaceResponse | undefined =
    byName.data?.find((p) => p.id === id) ?? popular.data?.find((p) => p.id === id)
  const loading = (!!name && byName.isLoading) || (!place && popular.isLoading)
  const error = !place && (byName.error || popular.error)

  if (loading) {
    return (
      <div className="flex flex-col gap-4 rounded-[28px] border border-line bg-surface p-6" aria-busy="true">
        <Skeleton className="h-9 w-56 rounded-full" />
        <Skeleton className="h-4 w-40 rounded-full" />
        <Skeleton className="h-10 w-64 rounded-full" />
      </div>
    )
  }
  if (error) return <InlineError error={error} onRetry={() => void (byName.mutate(), popular.mutate())} />
  if (!place) {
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

  const title = (locale === "km" && place.nameKm) || place.nameEn
  return (
    <>
      <section className="flex animate-enter flex-col gap-4 overflow-hidden rounded-[28px] border border-line bg-surface">
        <div className="relative bg-[linear-gradient(135deg,#0ea5a4,#3b82f6_55%,#7b2ff2)] px-5 pt-14 pb-5 text-white sm:px-6">
          <p lang={locale} className="flex items-center gap-1.5 text-label-m text-white/85">
            <MapPin className="size-4" /> {t(TYPE_LABEL[place.type])}
            {place.popular ? ` · ${t({ en: "Popular", km: "ពេញនិយម" })}` : ""}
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
          <Button asChild className="press">
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(`${place.nameEn} Cambodia`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation /> {t({ en: "Directions", km: "ទិសដៅ" })}
            </a>
          </Button>
          <ShareDialog url={`/place/${place.id}?name=${encodeURIComponent(place.nameEn)}`} title={title}>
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
  const { t, locale } = useLocale()
  const q = place.nameEn
  const list = useCursorList<PostResponse>(["search", "posts", q], (cursor) =>
    api.search(q, "posts", { cursor, limit: 18 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return <GridEmpty text={{ en: `No public posts mention ${q} yet.`, km: `មិនទាន់មានការបង្ហោះសាធារណៈនិយាយពី ${q} ទេ។` }} />
  return (
    <>
      <p lang={locale} className="mt-4 text-body-s text-muted-foreground">
        {t({ en: `Public posts that mention ${q}`, km: `ការបង្ហោះសាធារណៈដែលនិយាយពី ${q}` })}
      </p>
      <PostGrid posts={list.items} firstLoad={firstLoad} />
      <ListFooter list={list} />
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
