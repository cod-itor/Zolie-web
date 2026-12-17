"use client"

import { ViewTransition } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Check, Clock, MapPin, Star } from "lucide-react"

import { RemoteImage } from "@/components/shared/remote-image"
import { AvatarStack } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { prefetch } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { EventResponse, RsvpStatus } from "@/types/api"

import { categoryOf, eventDate, eventKey, fetchEvent, friendsLine, priceLabel, whereLabel } from "./event-utils"
import { useRsvp } from "./use-rsvp"

/** Cover image, or a calm gradient with the category emoji when the host added none. */
export function EventCover({
  event,
  sizes,
  priority,
  onExpired,
  className,
}: {
  event: Pick<EventResponse, "coverUrl" | "category">
  sizes: string
  priority?: boolean
  onExpired?: () => void
  className?: string
}) {
  if (!event.coverUrl) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,var(--zo-brand-primary),#f43f6e)] text-[56px]",
          className,
        )}
      >
        {categoryOf(event.category).emoji}
      </span>
    )
  }
  return (
    <RemoteImage
      src={event.coverUrl}
      alt=""
      fill
      sizes={sizes}
      priority={priority}
      onExpired={onExpired}
      className={cn("object-cover", className)}
    />
  )
}

/** Interested / Going toggles (optimistic, reconciled with the server's EventResponse). */
export function RsvpButtons({
  event,
  onChange,
  className,
  size = "default",
}: {
  event: EventResponse
  onChange?: (e: EventResponse) => void
  className?: string
  size?: "default" | "lg"
}) {
  const { rsvp, set } = useRsvp(event, onChange)
  return <RsvpToggle value={rsvp} onTap={set} className={className} size={size} />
}

export function RsvpToggle({
  value,
  onTap,
  className,
  size = "default",
}: {
  value: RsvpStatus | null
  onTap: (s: RsvpStatus) => void
  className?: string
  size?: "default" | "lg"
}) {
  const { t, locale } = useLocale()
  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <Button
        variant={value === "going" ? "default" : "outline"}
        size={size}
        aria-pressed={value === "going"}
        onClick={() => onTap("going")}
        className="press"
        lang={locale}
      >
        <Check key={String(value === "going")} className={cn(value === "going" && "animate-pop")} />
        {t({ en: "Going", km: "នឹងទៅ" })}
      </Button>
      <Button
        variant={value === "interested" ? "secondary" : "outline"}
        size={size}
        aria-pressed={value === "interested"}
        onClick={() => onTap("interested")}
        className="press"
        lang={locale}
      >
        <Star
          key={String(value === "interested")}
          className={cn(value === "interested" && "animate-pop fill-current")}
        />
        {t({ en: "Interested", km: "ចាប់អារម្មណ៍" })}
      </Button>
    </div>
  )
}

/** Event card (Figma: Event card / Card layout). Used by the events list, landing and right rail. */
export function EventCard({
  event,
  className,
  interactive = true,
  priority,
  onChange,
  style,
}: {
  event: EventResponse
  className?: string
  /** false = display only (landing) */
  interactive?: boolean
  priority?: boolean
  /** Called with the updated event after an RSVP (optimistic, then the server's copy) */
  onChange?: (e: EventResponse) => void
  style?: React.CSSProperties
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const d = eventDate(event.startsAt, locale)
  const cat = categoryOf(event.category)
  const where = whereLabel(event, locale)
  const warm = () => prefetch(eventKey(event.id), fetchEvent(event.id))
  return (
    <article
      style={style}
      className={cn(
        "flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-2 pb-3 transition-shadow duration-standard hover:shadow-md",
        className,
      )}
    >
      <Link
        href={`/events/${event.id}`}
        className="group flex flex-col gap-3 rounded-[18px] outline-none focus-visible:shadow-focus"
        tabIndex={interactive ? 0 : -1}
        onMouseEnter={interactive ? warm : undefined}
        onFocus={interactive ? warm : undefined}
        // Seed the detail page with what we already have, so it opens instantly (and the cover morphs)
        onClick={() => void mutate(eventKey(event.id), (cur?: EventResponse) => cur ?? event, { revalidate: false })}
      >
        <ViewTransition name={`event-cover-${event.id}`} share="morph" default="none">
          <div className="relative aspect-[253/143] overflow-hidden rounded-[18px] bg-subtle">
            <EventCover
              event={event}
              priority={priority}
              sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 100vw"
              className="transition-transform duration-large ease-enter group-hover:scale-[1.03]"
            />
            <span className="absolute top-2.5 left-2.5 flex w-11 flex-col items-center rounded-[12px] bg-white py-1 leading-none text-ink shadow-sm">
              <span className="text-[10px] font-bold tracking-[0.08em] text-brand">{d.month}</span>
              <span className="text-[19px] leading-6 font-extrabold">{d.day}</span>
            </span>
            <span
              lang={locale}
              className="absolute top-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white backdrop-blur-sm"
            >
              {t(cat.label)}
            </span>
          </div>
        </ViewTransition>
        <div className="flex flex-col gap-1.5 px-1.5">
          <h3 className="line-clamp-2 text-title-l text-foreground group-hover:underline">{event.title}</h3>
          <p lang={locale} className="flex items-center gap-2 text-body-s text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden="true" /> {d.label} · {d.time}
          </p>
          <p lang={locale} className="flex items-center gap-2 text-body-s text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {where ? `${where} · ` : ""}
              {t(priceLabel(event))}
            </span>
          </p>
          <p lang={locale} className="flex min-h-[22px] items-center gap-2 text-body-s text-muted-foreground">
            {event.friendsGoing.length > 0 && (
              <AvatarStack srcs={event.friendsGoing.map((f) => f.avatarUrl)} size={22} />
            )}
            {t(friendsLine(event))}
          </p>
        </div>
      </Link>
      {interactive && <RsvpButtons event={event} onChange={onChange} className="px-1.5" />}
    </article>
  )
}

export function EventCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-2 pb-3" aria-hidden="true">
      <Skeleton className="aspect-[253/143] rounded-[18px]" />
      <div className="flex flex-col gap-2 px-1.5">
        <Skeleton className="h-5 w-3/4 rounded-full" />
        <Skeleton className="h-3.5 w-1/2 rounded-full" />
        <Skeleton className="h-3.5 w-2/3 rounded-full" />
        <Skeleton className="h-3.5 w-1/3 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 px-1.5">
        <Skeleton className="h-10 rounded-full" />
        <Skeleton className="h-10 rounded-full" />
      </div>
    </div>
  )
}
