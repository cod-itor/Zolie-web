"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Check, Clock, MapPin, Star } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { AvatarStack } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { rsvpEvent } from "@/lib/api/mutations"
import { eventDateParts } from "@/lib/format"
import type { EventResponse } from "@/types/api"

export const CATEGORY_LABEL: Record<EventResponse["category"], string> = {
  FESTIVAL: "Festival",
  MARKET: "Market",
  MUSIC: "Music",
  FOOD: "Food",
  SPORT: "Sports",
  COMMUNITY: "Community",
}

export function friendsLine(e: EventResponse) {
  const first = e.friendsGoing[0]?.displayName.split(" ")[0]
  if (e.friendsGoingCount === 0) return `${e.goingCount} going`
  if (e.friendsGoingCount === 1) return `${first} is ${e.myRsvp === "GOING" ? "going" : "interested"}`
  if (e.friendsGoingCount <= 2) return `${e.friendsGoingCount} friends interested`
  return `${first} and ${e.friendsGoingCount - 1} friends going`
}

export function useRsvp(event: EventResponse) {
  const [rsvp, setRsvp] = useState(event.myRsvp)
  const set = (next: EventResponse["myRsvp"]) => {
    const value = rsvp === next ? null : next
    setRsvp(value)
    void rsvpEvent(event.id, value)
    if (value === "GOING")
      toast.success(`You’re going to ${event.title}`, { description: "We’ll remind you the day before." })
  }
  return [rsvp, set] as const
}

export function RsvpButtons({
  event,
  className,
  size = "default",
}: {
  event: EventResponse
  className?: string
  size?: "default" | "lg"
}) {
  const [rsvp, set] = useRsvp(event)
  return (
    <div className={cn("grid grid-cols-2 gap-2", className)}>
      <Button
        variant={rsvp === "INTERESTED" ? "default" : rsvp === "GOING" ? "outline" : "secondary"}
        size={size}
        aria-pressed={rsvp === "INTERESTED"}
        onClick={() => set("INTERESTED")}
      >
        <Star className={cn(rsvp === "INTERESTED" && "fill-current")} /> Interested
      </Button>
      <Button
        variant={rsvp === "GOING" ? "default" : "outline"}
        size={size}
        aria-pressed={rsvp === "GOING"}
        onClick={() => set("GOING")}
      >
        <Check /> {rsvp === "GOING" ? "Going" : "Going?"}
      </Button>
    </div>
  )
}

/** Event card (Figma: Event card / Card layout). */
export function EventCard({
  event,
  className,
  interactive = true,
}: {
  event: EventResponse
  className?: string
  interactive?: boolean
}) {
  const d = eventDateParts(event.startsAt)
  return (
    <article className={cn("flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-2 pb-3", className)}>
      <Link
        href={`/events/${event.id}`}
        className="group flex flex-col gap-3 rounded-[18px] outline-none focus-visible:shadow-focus"
        tabIndex={interactive ? 0 : -1}
      >
        <div className="relative aspect-[253/143] overflow-hidden rounded-[18px] bg-subtle">
          <Image
            src={event.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1280px) 260px, (min-width: 768px) 45vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span className="absolute top-2.5 left-2.5 flex w-11 flex-col items-center rounded-[12px] bg-white py-1 leading-none text-ink shadow-sm">
            <span className="text-[10px] font-bold tracking-[0.08em] text-brand">{d.month}</span>
            <span className="text-[19px] leading-6 font-extrabold">{d.day}</span>
          </span>
          <span className="absolute top-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white backdrop-blur-sm">
            {CATEGORY_LABEL[event.category]}
          </span>
        </div>
        <div className="flex flex-col gap-1.5 px-1.5">
          <h3 className="text-title-l text-foreground group-hover:underline">{event.title}</h3>
          <p className="flex items-center gap-2 text-body-s text-muted-foreground">
            <Clock className="size-3.5 shrink-0" /> {d.label} · {d.time}
          </p>
          <p className="flex items-center gap-2 text-body-s text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {event.venueName}, {event.province} · {event.priceText}
            </span>
          </p>
          <p className="flex items-center gap-2 text-body-s text-muted-foreground">
            <AvatarStack srcs={event.friendsGoing.map((f) => f.avatarUrl)} size={22} />
            {friendsLine(event)}
          </p>
        </div>
      </Link>
      {interactive && <RsvpButtons event={event} className="px-1.5" />}
    </article>
  )
}
