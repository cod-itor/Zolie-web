"use client"

/**
 * Right-rail panels (stories, contacts, trending, upcoming events) on the real API.
 * Each panel fetches on its own (in parallel), shows a matching skeleton, and hides itself
 * quietly on error or when empty — the rail must never break a page.
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react"
import Link from "next/link"
import { Check, ChevronRight, Flame, Hash, Search } from "lucide-react"

import { openChatWindow } from "@/components/messages/chat-dock"
import { FollowButton } from "@/components/profile/follow-button"
import { PanelHeader, VerifiedBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { api, isApiError } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useSession } from "@/lib/auth/session"
import { compactNumber, eventDateParts } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { suggestionReason } from "@/lib/suggestions"
import { cn } from "@/lib/utils"
import type { EventResponse } from "@/types/api"

/*
 * Rail reveal gate: the right rail shows its panels all at once, after each one has its data (or 2.5 s at
 * most). Panels that end up empty hide themselves, so revealing them one by one made the footer and the
 * later panels jump (layout shift); hidden content moving around doesn't count and nobody sees it.
 */
const RailGateContext = createContext<((id: string) => void) | null>(null)

/** A rail panel reports once its first load has settled (data, empty or error). No-op outside the rail. */
function useRailReady(id: string, ready: boolean) {
  const report = useContext(RailGateContext)
  useEffect(() => {
    if (ready) report?.(id)
  }, [report, id, ready])
}

export function RailGate({
  ids,
  className,
  children,
}: {
  ids: string[]
  className?: string
  children: React.ReactNode
}) {
  const [pending, setPending] = useState(() => new Set(ids))
  const [timedOut, setTimedOut] = useState(false)
  const report = useCallback(
    (id: string) =>
      setPending((p) => {
        if (!p.has(id)) return p
        const n = new Set(p)
        n.delete(id)
        return n
      }),
    [],
  )
  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 2500)
    return () => window.clearTimeout(t)
  }, [])
  const open = timedOut || pending.size === 0
  return (
    <RailGateContext value={report}>
      <div className={cn(className, open ? "animate-fade-in" : "invisible")} aria-busy={!open}>
        {children}
      </div>
    </RailGateContext>
  )
}

/** Search pill used at the top of right columns. */
export function SearchField({ placeholder, href = "/search" }: { placeholder?: string; href?: string }) {
  const { t } = useLocale()
  return (
    <Link
      href={href}
      className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle pr-2 pl-4 text-body-m text-faint transition-colors duration-micro outline-none hover:border-line-default focus-visible:shadow-focus"
    >
      <Search className="size-5 text-muted-foreground" />
      <span className="flex-1 truncate">
        {placeholder ?? t({ en: "Search people, places, #tags", km: "ស្វែងរកមនុស្ស ទីកន្លែង #ស្លាក" })}
      </span>
      <kbd className="flex size-7 items-center justify-center rounded-[8px] border border-line-default bg-surface font-sans text-label-s text-muted-foreground">
        /
      </kbd>
    </Link>
  )
}

export function StoryBubble({
  href,
  src,
  label,
  ring,
  isMe,
  size = 68,
  onPointerEnter,
}: {
  href: string
  src: string | null | undefined
  label: string
  ring: "none" | "story" | "seen" | "close-friends"
  isMe?: boolean
  size?: number
  onPointerEnter?: () => void
}) {
  return (
    <Link
      href={href}
      onPointerEnter={onPointerEnter}
      className="group flex w-[76px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <span className="relative">
        <UserAvatar
          src={src}
          alt=""
          name={label}
          size={size}
          ring={isMe ? "none" : ring}
          className="transition-transform duration-standard ease-spring group-hover:scale-[1.04] group-active:scale-95"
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

/** Loading shape of one rail panel: title + rows (avatar/tile + two lines). Same spacing as the real panels. */
export function PanelSkeleton({ rows = 3, round = false }: { rows?: number; round?: boolean }) {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden="true">
      <Skeleton className="h-5 w-32 rounded-full" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className={cn("size-11", round ? "rounded-full" : "rounded-md")} />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-3/4 rounded-full" />
            <Skeleton className="h-3 w-1/2 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Story rings (GET /stories/feed), signed-in only */
export function StoriesPanel() {
  const { me } = useSession()
  const { t } = useLocale()
  const { data, isLoading, error } = useApi(keys.storyRings, () => api.stories.feed())
  useRailReady("stories", !isLoading)
  if (isLoading) return <PanelSkeleton rows={1} round />
  if (error || !me) return null
  const rings = (data ?? []).filter((r) => r.user.id !== me.id)
  const mine = (data ?? []).find((r) => r.user.id === me.id)
  // Only "Your story" (nobody you follow has a story) → no panel; "Add story" stays in the Create menu
  if (rings.length === 0) return null
  return (
    <section aria-labelledby="stories-h" className="flex flex-col gap-3.5">
      <PanelHeader
        title={<span id="stories-h">{t({ en: "Stories", km: "រឿង" })}</span>}
        href={rings[0] ? `/stories/${rings[0].user.username}` : undefined}
        action={t({ en: "Watch all", km: "មើលទាំងអស់" })}
      />
      <ul className="flex gap-2">
        <li>
          <StoryBubble
            href={mine ? `/stories/${me.username}` : "/stories/create"}
            src={me.avatarUrl}
            label={t({ en: "Your story", km: "រឿងរបស់អ្នក" })}
            ring={mine ? (mine.hasUnseen ? "story" : "seen") : "none"}
            isMe={!mine}
            size={60}
          />
        </li>
        {rings.slice(0, 3).map((r) => (
          <li key={r.user.id}>
            <StoryBubble
              href={`/stories/${r.user.username}`}
              src={r.user.avatarUrl}
              label={r.user.username}
              ring={r.isCloseFriends ? "close-friends" : r.hasUnseen ? "story" : "seen"}
              size={60}
              onPointerEnter={() => prefetch(keys.profile(r.user.username), () => api.users.profile(r.user.username))}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * People you might like (GET /users/suggested): 5 rows with a one-line reason and a Follow button.
 * Hidden while loading fails, when the API isn't there yet, or when there's nobody to suggest.
 */
// Older servers answer 404: remember that for this page session instead of asking on every page
let suggestedMissing = false

export function SuggestedPanel() {
  const { t } = useLocale()
  const { data, isLoading, error } = useApi(
    // Same key as the home row and Explore people (first-run.tsx, explore.tsx): one request per page
    suggestedMissing ? null : ["users-suggested", 12],
    () =>
      api.users.suggested(12).catch((e: unknown) => {
        if (isApiError(e) && e.status === 404) suggestedMissing = true
        throw e
      }),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )
  useRailReady("suggested", !isLoading)
  if (isLoading) return <PanelSkeleton rows={3} round />
  const people = (data?.items ?? []).filter((it) => it.user.followStatus !== "following").slice(0, 5)
  if (error || people.length === 0) return null
  return (
    <section aria-labelledby="suggested-h" className="flex flex-col gap-3">
      <PanelHeader title={<span id="suggested-h">{t({ en: "Suggested for you", km: "ណែនាំសម្រាប់អ្នក" })}</span>} />
      <ul className="flex flex-col gap-1">
        {people.map((it) => (
          <li key={it.user.id} className="flex items-center gap-3 rounded-[14px] px-2 py-1.5">
            <Link
              href={`/u/${it.user.username}`}
              onPointerEnter={() => prefetch(keys.profile(it.user.username), () => api.users.profile(it.user.username))}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] outline-none focus-visible:shadow-focus"
            >
              <UserAvatar src={it.user.avatarUrl} alt="" name={it.user.displayName} size={36} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate text-title-s">{it.user.displayName}</span>
                  {it.user.verified && <VerifiedBadge className="size-3.5" />}
                </span>
                <span className="block truncate text-caption text-muted-foreground">{suggestionReason(it, t)}</span>
              </span>
            </Link>
            <FollowButton
              size="sm"
              tone="soft"
              userId={it.user.id}
              name={it.user.displayName}
              status={it.user.followStatus ?? "none"}
              followsMe={it.reason === "follows_you"}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** People you chat with (first page of the inbox), online first. */
export function ContactsPanel() {
  const { t } = useLocale()
  const { data, isLoading, error } = useApi(["rail-contacts"], () => api.conversations.list("inbox", { limit: 12 }))
  useRailReady("contacts", !isLoading)
  if (isLoading) return <PanelSkeleton rows={4} round />
  const people = (data?.items ?? [])
    .filter((c) => c.type !== "group" && c.otherUser)
    .sort((a, b) => Number(b.otherUserOnline) - Number(a.otherUserOnline))
    .slice(0, 6)
  if (error || people.length === 0) return null
  return (
    <section aria-labelledby="contacts-h" className="flex flex-col gap-3">
      <PanelHeader
        title={<span id="contacts-h">{t({ en: "Contacts", km: "ទំនាក់ទំនង" })}</span>}
        href="/messages"
        action={t({ en: "Messages", km: "សារ" })}
      />
      <ul className="flex flex-col gap-1">
        {people.map((c) => (
          <li key={c.id}>
            <Link
              href={`/messages/${c.id}`}
              // Messenger-style: a docked chat window (desktop); the dock falls back to the chat page
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                e.preventDefault()
                openChatWindow(c.id)
              }}
              onPointerEnter={() => prefetch(keys.conversation(c.id), () => api.conversations.get(c.id))}
              className="flex items-center gap-3 rounded-[14px] px-2 py-1.5 transition-colors duration-micro outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <UserAvatar
                src={c.otherUser!.avatarUrl}
                alt=""
                name={c.otherUser!.displayName}
                size={36}
                online={c.otherUserOnline}
              />
              <span className="min-w-0 flex-1 truncate text-title-s">{c.otherUser!.displayName}</span>
              {c.unreadCount > 0 && <span className="size-2 animate-pop rounded-full bg-primary" aria-label="Unread" />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** GET /hashtags/trending (signed-in only on the backend) */
export function TrendingPanel({ limit = 4 }: { limit?: number }) {
  const { t } = useLocale()
  const { data, isLoading, error } = useApi(keys.trendingHashtags, () => api.hashtags.trending())
  useRailReady("trending", !isLoading)
  if (isLoading) return <PanelSkeleton rows={limit} />
  if (error || !data?.length) return null
  return (
    <section aria-labelledby="trending-h" className="flex flex-col gap-3.5">
      <PanelHeader
        title={<span id="trending-h">{t({ en: "Trending in Cambodia", km: "ពេញនិយមនៅកម្ពុជា" })}</span>}
        href="/search?tab=hashtags"
      />
      <ul className="flex flex-col gap-3">
        {data.slice(0, limit).map((tag) => (
          <li key={tag.tag}>
            <Link
              href={`/tag/${encodeURIComponent(tag.tag)}`}
              className="group flex items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
            >
              <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand-text transition-transform duration-standard ease-spring group-hover:scale-105">
                <Hash className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className="block truncate text-title-s group-hover:underline"
                  lang={/[ក-៿]/.test(tag.tag) ? "km" : undefined}
                >
                  #{tag.tag}
                </span>
                <span className="block text-caption text-faint">
                  {compactNumber(tag.postCount)} {t({ en: "posts", km: "ការបង្ហោះ" })}
                </span>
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
  const { locale } = useLocale()
  const d = eventDateParts(iso, locale)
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
  const { t, locale } = useLocale()
  const d = eventDateParts(event.startsAt, locale)
  const where = event.venueName ?? event.place?.nameEn
  return (
    <Link
      href={`/events/${event.id}`}
      onPointerEnter={() => prefetch(keys.event(event.id), () => api.events.get(event.id))}
      className="group flex items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <DateTile iso={event.startsAt} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-title-s group-hover:underline">{event.title}</span>
        <span className="block truncate text-caption text-faint">
          {d.time}
          {where ? ` · ${where}` : ""}
        </span>
        {event.myRsvp === "going" && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-label-s text-success">
            <Check className="size-3" strokeWidth={3} /> {t({ en: "Going", km: "នឹងទៅ" })}
          </span>
        )}
      </span>
      <ChevronRight className="size-5 text-muted-foreground transition-transform duration-micro group-hover:translate-x-0.5" />
    </Link>
  )
}

/** GET /events (public) — next few upcoming events */
export function UpcomingEventsPanel() {
  const { t } = useLocale()
  const { data, isLoading, error } = useApi(keys.events("rail"), () => api.events.list({ limit: 3 }))
  useRailReady("events", !isLoading)
  if (isLoading) return <PanelSkeleton rows={2} />
  if (error || !data?.items.length) return null
  return (
    <section aria-labelledby="events-h" className="flex flex-col gap-3.5">
      <PanelHeader
        title={<span id="events-h">{t({ en: "Upcoming events", km: "ព្រឹត្តិការណ៍ខាងមុខ" })}</span>}
        href="/events"
      />
      <ul className="flex flex-col gap-3.5">
        {data.items.map((e) => (
          <li key={e.id}>
            <EventRow event={e} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FooterLinks() {
  const { setLocale, locale } = useLocale()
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
        <button
          type="button"
          lang={locale === "en" ? "km" : "en"}
          onClick={() => setLocale(locale === "en" ? "km" : "en")}
          className={cn("hover:underline", locale === "en" && "font-khmer")}
        >
          {locale === "en" ? "ភាសាខ្មែរ" : "English"}
        </button>
      </nav>
      <p>© 2026 Zolie · Made in Phnom Penh</p>
    </footer>
  )
}
