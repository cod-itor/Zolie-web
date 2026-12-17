import Link from "next/link"
import { Check, ChevronRight, Flame, Hash, Search } from "lucide-react"

import { FollowButton } from "@/components/profile/follow-button"
import { PanelHeader } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { getEvents, getStories, getSuggestedUsers, getTrendingHashtags } from "@/lib/api"
import { compactNumber, eventDateParts } from "@/lib/format"
import type { EventResponse } from "@/types/api"

/** Search pill used at the top of right columns (Figma: Search field). */
export function SearchField({
  placeholder = "Search people, places, #tags",
  href = "/search",
}: {
  placeholder?: string
  href?: string
}) {
  return (
    <Link
      href={href}
      className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle pr-2 pl-4 text-body-m text-faint transition-colors outline-none hover:border-line-default focus-visible:shadow-focus"
    >
      <Search className="size-5 text-muted-foreground" />
      <span className="flex-1 truncate">{placeholder}</span>
      <kbd className="flex size-7 items-center justify-center rounded-[8px] border border-line-default bg-surface font-sans text-label-s text-muted-foreground">
        /
      </kbd>
    </Link>
  )
}

export async function StoriesPanel({ guest = false }: { guest?: boolean }) {
  const all = await getStories()
  // Guests don't have a story of their own, and close-friends stories are never public
  const stories = guest ? all.slice(1).filter((s) => !s.closeFriends) : all
  return (
    <section aria-labelledby="stories-h" className="flex flex-col gap-3.5">
      <PanelHeader
        title={<span id="stories-h">Stories</span>}
        href={`/stories/${stories[guest ? 0 : 1]?.author.username}`}
        action="Watch all"
      />
      <ul className="flex gap-3">
        {stories.slice(0, 4).map((s, i) => (
          <li key={s.id}>
            <StoryBubble
              href={i === 0 && !guest ? "/stories/create" : `/stories/${s.author.username}`}
              src={s.author.avatarUrl}
              label={i === 0 && !guest ? "Your story" : s.author.username}
              ring={i === 0 && !guest ? "none" : s.closeFriends ? "close-friends" : s.seen ? "seen" : "story"}
              isMe={i === 0 && !guest}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function StoryBubble({
  href,
  src,
  label,
  ring,
  isMe,
  size = 68,
}: {
  href: string
  src: string
  label: string
  ring: "none" | "story" | "seen" | "close-friends"
  isMe?: boolean
  size?: number
}) {
  return (
    <Link
      href={href}
      className="group flex w-[76px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <span className="relative">
        <UserAvatar
          src={src}
          alt=""
          size={size}
          ring={isMe ? "none" : ring}
          className="transition-transform group-hover:scale-[1.03]"
        />
        {isMe && (
          <span className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full border-2 border-surface bg-primary text-[18px] leading-none text-white">
            +
          </span>
        )}
      </span>
      <span className="w-full truncate text-center text-caption text-foreground">{label}</span>
    </Link>
  )
}

export async function SuggestedPanel() {
  const people = await getSuggestedUsers()
  return (
    <section aria-labelledby="suggested-h" className="flex flex-col gap-3.5">
      <PanelHeader title={<span id="suggested-h">Suggested for you</span>} href="/search?tab=people" />
      <ul className="flex flex-col gap-3.5">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Link href={`/u/${p.username}`} className="rounded-full outline-none focus-visible:shadow-focus">
              <UserAvatar src={p.avatarUrl} alt="" size={40} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/u/${p.username}`} className="block truncate text-title-s hover:underline">
                {p.displayName}
              </Link>
              <p className="truncate text-caption text-faint">{p.reason}</p>
            </div>
            <FollowButton userId={p.id} name={p.displayName} followsMe={p.followsMe} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  )
}

export async function TrendingPanel({ limit = 4 }: { limit?: number }) {
  const tags = await getTrendingHashtags()
  return (
    <section aria-labelledby="trending-h" className="flex flex-col gap-3.5">
      <PanelHeader title={<span id="trending-h">Trending in Cambodia</span>} href="/search?tab=hashtags" />
      <ul className="flex flex-col gap-3.5">
        {tags.slice(0, limit).map((t) => (
          <li key={t.tag}>
            <Link
              href={`/tag/${encodeURIComponent(t.tag)}`}
              className="group flex items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand-text">
                <Hash className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className="block truncate text-title-s group-hover:underline"
                  lang={/[\u1780-\u17FF]/.test(t.tag) ? "km" : undefined}
                >
                  #{t.tag}
                </span>
                <span className="block text-caption text-faint">{compactNumber(t.postCount)} posts</span>
              </span>
              <Flame className="size-[18px] text-sun" aria-label="Trending" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DateTile({ iso, className = "" }: { iso: string; className?: string }) {
  const d = eventDateParts(iso)
  return (
    <span
      className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-md bg-subtle leading-none ${className}`}
    >
      <span className="text-[10px] font-bold tracking-[0.08em] text-brand-text">{d.month}</span>
      <span className="text-[18px] leading-6 font-extrabold text-foreground">{d.day}</span>
    </span>
  )
}

export function EventRow({ event }: { event: EventResponse }) {
  const d = eventDateParts(event.startsAt)
  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <DateTile iso={event.startsAt} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-title-s group-hover:underline">{event.title}</span>
        <span className="block truncate text-caption text-faint">
          {d.time} · {event.venueName}
        </span>
        {event.myRsvp === "GOING" && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-label-s text-success">
            <Check className="size-3" strokeWidth={3} /> Going
          </span>
        )}
      </span>
      <ChevronRight className="size-5 text-muted-foreground" />
    </Link>
  )
}

export async function UpcomingEventsPanel() {
  const events = await getEvents()
  return (
    <section aria-labelledby="events-h" className="flex flex-col gap-3.5">
      <PanelHeader title={<span id="events-h">Upcoming events</span>} href="/events" />
      <ul className="flex flex-col gap-3.5">
        {events.slice(0, 2).map((e) => (
          <li key={e.id}>
            <EventRow event={e} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FooterLinks() {
  return (
    <footer className="text-caption leading-5 text-faint">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-1">
        {["About", "Help", "Privacy", "Terms"].map((l) => (
          <span key={l}>
            <Link href="/settings/help" className="hover:underline">
              {l}
            </Link>{" "}
            ·
          </span>
        ))}
        <Link href="/settings/language" lang="km" className="font-khmer hover:underline">
          ភាសាខ្មែរ
        </Link>
      </nav>
      <p>© 2026 Zolie · Made in Phnom Penh</p>
    </footer>
  )
}

export function RightRailSkeleton() {
  return (
    <div className="flex flex-col gap-7" aria-hidden="true">
      {[130, 188, 258].map((h) => (
        <div key={h} className="animate-pulse rounded-[20px] bg-subtle" style={{ height: h }} />
      ))}
    </div>
  )
}
