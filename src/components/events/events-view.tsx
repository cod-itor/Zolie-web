"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarSearch, Check, ChevronDown, Flame, MapPin, Plus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { EventResponse } from "@/types/api"

import { EventCard } from "./event-card"

const WHEN = ["This weekend", "Today", "Next week", "Pick dates"]
const CATS: { id: EventResponse["category"] | "OTHER"; label: string; emoji: string }[] = [
  { id: "FESTIVAL", label: "Festival", emoji: "🎉" },
  { id: "MUSIC", label: "Music", emoji: "🎵" },
  { id: "FOOD", label: "Food", emoji: "🍜" },
  { id: "SPORT", label: "Sports", emoji: "🏸" },
  { id: "MARKET", label: "Market", emoji: "🛍️" },
  { id: "COMMUNITY", label: "Community", emoji: "🤝" },
]
const CITIES = ["Phnom Penh", "Siem Reap", "Kampot", "Battambang", "All of Cambodia"]

/** "What’s on" list with filters (Figma: Events · Desktop / Tablet / Mobile). */
export function EventsView({
  events,
  featured,
}: {
  events: EventResponse[]
  featured: { title: string; dates: string; where: string; price: string; coverUrl: string }
}) {
  const [when, setWhen] = useState(WHEN[0])
  const [cats, setCats] = useState<string[]>([])
  const [city, setCity] = useState("Phnom Penh")
  const list = events.filter((e) => cats.length === 0 || cats.includes(e.category))
  return (
    <>
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <h1 className="text-h1">What’s on</h1>
          <p className="text-body-s text-muted-foreground">Festivals, food and music near you</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <MapPin /> {city} <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={city} onValueChange={setCity}>
              {CITIES.map((c) => (
                <DropdownMenuRadioItem key={c} value={c}>
                  {c}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button asChild>
          <Link href="/events/new">
            <Plus /> Host an event
          </Link>
        </Button>
      </div>

      <div className="-mx-4 mt-5 scrollbar-none flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="When">
        {WHEN.map((w) => (
          <button
            key={w}
            type="button"
            role="radio"
            aria-checked={when === w}
            onClick={() => setWhen(w)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-4 text-label-m",
              when === w ? "border-primary bg-primary text-white" : "border-line-default bg-surface hover:bg-subtle",
            )}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="-mx-4 mt-3 scrollbar-none flex gap-2 overflow-x-auto px-4" aria-label="Categories">
        {CATS.map((c) => {
          const on = cats.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => setCats((a) => (on ? a.filter((x) => x !== c.id) : [...a, c.id]))}
              className={cn(
                "flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-label-l",
                on ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default bg-surface hover:bg-subtle",
              )}
            >
              <span aria-hidden="true">{c.emoji}</span> {c.label} {on && <Check className="size-4" />}
            </button>
          )
        })}
      </div>

      <Link
        href="/events/e_waterfest"
        className="group relative mt-5 block aspect-[16/9] overflow-hidden rounded-[28px] sm:aspect-[557/238]"
      >
        <Image
          src={featured.coverUrl}
          alt=""
          fill
          priority
          sizes="(min-width: 1280px) 560px, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,6,32,0.1),rgba(13,6,32,0.75))]" />
        <div className="absolute inset-x-5 top-5 text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-1 text-label-s text-ink">
            <Flame className="size-3.5" /> Featured this week
          </span>
          <p className="mt-2 text-h2 drop-shadow sm:text-[34px] sm:leading-[42px]">{featured.title}</p>
          <p className="text-body-s text-white/85">
            {featured.dates} · {featured.where} · {featured.price}
          </p>
        </div>
      </Link>

      {list.length === 0 ? (
        <div className="mt-5 rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<CalendarSearch />}
            title="Nothing matches yet"
            description="Try another category or a different weekend — or host something yourself."
            action={
              <Button variant="outline" onClick={() => setCats([])}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {list.map((e) => (
            <li key={e.id}>
              <EventCard event={e} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
