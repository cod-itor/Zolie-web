"use client"

/**
 * Event page: GET /events/{id} (keys.event — warmed by hover prefetch / seeded on click from the
 * list, so the cover morphs in). Host, place/venue, price, friends going, guest list
 * (GET /events/{id}/attendees, only when showGuestList or I host it), optimistic RSVP,
 * share, report the host, and edit / cancel for my own events.
 */
import { lazy, startTransition, Suspense, useEffect, useState, ViewTransition } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { Calendar, CalendarX, Flag, Lock, MapPin, Pencil, Send, Trash2, Users } from "lucide-react"
import { toast } from "sonner"

import { ShareDialog } from "@/components/feed/share-dialog"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useIsGuest } from "@/components/guest/auth-gate"
import { api } from "@/lib/api"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useApi, useCursorList, useInvalidate } from "@/lib/api/hooks"
import { fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { EventResponse, RsvpStatus } from "@/types/api"

import { EventCover, RsvpToggle } from "./event-card"
import {
  categoryOf,
  eventDate,
  eventKey,
  fetchEvent,
  placeName,
  priceLabel,
  timeRange,
  BE_FIRST,
  countsLine,
} from "./event-utils"
import { EventDetailBodySkeleton, PersonRowSkeleton } from "./page-skeletons"
import { useRsvp } from "./use-rsvp"
import { useEventsLive } from "./use-events-live"

// The report flow is only needed once someone taps the flag: load its code then, not with the page
const ReportDialog = lazy(() => import("@/components/report/report-flow").then((m) => ({ default: m.ReportDialog })))

/**
 * true one frame after the first paint, as a non-urgent update. Below-the-fold parts (guest list) mount
 * then, so opening an event (and its cover morph) only pays for what’s on screen.
 */
function useAfterFirstPaint() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => startTransition(() => setReady(true)))
    return () => cancelAnimationFrame(id)
  }, [])
  return ready
}

export function EventDetail() {
  const { id } = useParams<{ id: string }>()
  const { t } = useLocale()
  const { data: event, error, mutate } = useApi(eventKey(id), fetchEvent(id))
  useEventsLive()

  if (!event) {
    if (error && hasCode(error, "NOT_FOUND", "FORBIDDEN")) {
      return (
        <div className="mt-6 animate-fade-in rounded-[28px] border border-line bg-surface">
          <EmptyState
            icon={<CalendarX />}
            title={t({ en: "This event isn’t available", km: "ព្រឹត្តិការណ៍នេះមិនមានទេ" })}
            description={t({
              en: "It may have been cancelled, or it’s only visible to the host’s followers.",
              km: "វាប្រហែលជាត្រូវបានលុបចោល ឬបង្ហាញតែអ្នកតាមដានម្ចាស់ប៉ុណ្ណោះ។",
            })}
            action={
              <Button asChild>
                <Link href="/events">{t({ en: "See what’s on", km: "មើលព្រឹត្តិការណ៍" })}</Link>
              </Button>
            }
          />
        </div>
      )
    }
    if (error) return <InlineError className="mt-6" error={error} onRetry={() => void mutate()} />
    return <EventDetailBodySkeleton />
  }
  return <Detail event={event} onExpired={() => void mutate()} />
}

function Detail({ event, onExpired }: { event: EventResponse; onExpired: () => void }) {
  const { t, locale } = useLocale()
  const isGuest = useIsGuest()
  const d = eventDate(event.startsAt, locale)
  const cat = categoryOf(event.category)
  const place = placeName(event.place, locale)
  const mapQuery = [event.venueName, event.place?.nameEn, "Cambodia"].filter(Boolean).join(", ")
  const canSeeGuests = !isGuest && (event.showGuestList || event.isMine)
  const later = useAfterFirstPaint()

  return (
    <>
      <ViewTransition name={`event-cover-${event.id}`} share={{ tab: "none", default: "morph" }} default="none">
        <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] bg-subtle sm:aspect-[960/380]">
          <EventCover
            event={event}
            priority
            sizes="(min-width: 1024px) 896px, calc(100vw - 32px)"
            onExpired={onExpired}
          />
        </div>
      </ViewTransition>
      <div className="mt-4 flex animate-enter flex-wrap gap-2">
        <span lang={locale} className="rounded-full bg-sun-soft px-2.5 py-0.5 text-label-s text-warning">
          {cat.emoji} {t(cat.label)}
        </span>
        <span lang={locale} className="rounded-full bg-success-soft px-2.5 py-0.5 text-label-s text-success">
          {t(priceLabel(event))}
        </span>
        {event.visibility === "followers" && (
          <span lang={locale} className="flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-label-s">
            <Lock className="size-3" /> {t({ en: "Followers only", km: "អ្នកតាមដានប៉ុណ្ណោះ" })}
          </span>
        )}
      </div>
      <h1 className="mt-3 animate-enter text-h1 md:text-display-l">{event.title}</h1>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex animate-enter flex-col gap-5 [animation-delay:60ms]">
          <ul className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-4">
            <InfoRow icon={Calendar} title={d.long} sub={timeRange(event.startsAt, event.endsAt, locale)} />
            {(event.venueName || place) && (
              <InfoRow
                icon={MapPin}
                title={event.venueName ?? place ?? ""}
                sub={event.venueName && place ? place : undefined}
              />
            )}
            <li className="flex items-center gap-3">
              <Link href={`/u/${event.host.username}`} className="shrink-0" data-guest-ok>
                <UserAvatar src={event.host.avatarUrl} name={event.host.displayName} alt="" size={44} />
              </Link>
              <span className="min-w-0">
                <span lang={locale} className="block text-title-s">
                  {event.isMine
                    ? t({ en: "You’re hosting", km: "អ្នកជាម្ចាស់ព្រឹត្តិការណ៍" })
                    : t({ en: `Hosted by ${event.host.displayName}`, km: `រៀបចំដោយ ${event.host.displayName}` })}
                </span>
                <Link
                  href={`/u/${event.host.username}`}
                  data-guest-ok
                  className="block text-caption text-faint hover:underline"
                >
                  @{event.host.username}
                </Link>
              </span>
            </li>
          </ul>

          {event.description && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" lang={locale} className="text-title-l">
                {t({ en: "About", km: "អំពី" })}
              </h2>
              <p className="mt-2 text-body-l whitespace-pre-line text-muted-foreground">{event.description}</p>
            </section>
          )}

          {(event.venueName || event.place) && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
              target="_blank"
              rel="noreferrer"
              className="group relative block h-[180px] overflow-hidden rounded-[24px] bg-subtle outline-none [contain-intrinsic-size:auto_180px] [content-visibility:auto] focus-visible:shadow-focus"
            >
              <svg viewBox="0 0 400 200" className="size-full" preserveAspectRatio="none" aria-hidden="true">
                <g stroke="var(--zo-bg-surface)" strokeWidth="8">
                  <path d="M0 60H400M0 130H400M80 0V200M180 0V200M330 0V200" />
                </g>
                <path d="M260 0c-30 50 40 80 10 120s20 60 0 80" stroke="#93c5fd" strokeWidth="22" fill="none" />
              </svg>
              <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-surface bg-primary text-white shadow-md transition-transform duration-standard group-hover:scale-110">
                <MapPin className="size-5" />
              </span>
              <span
                lang={locale}
                className="absolute bottom-3 left-3 rounded-full bg-surface px-3 py-1 text-label-s shadow-sm"
              >
                {t({ en: "Open in Maps", km: "បើកក្នុងផែនទី" })}
              </span>
            </a>
          )}

          {canSeeGuests && later && (
            <div className="[contain-intrinsic-size:auto_160px] [content-visibility:auto]">
              <GuestList event={event} />
            </div>
          )}
        </div>
        <RsvpPanel event={event} />
      </div>
    </>
  )
}

function InfoRow({ icon: Icon, title, sub }: { icon: typeof Calendar; title: string; sub?: string }) {
  const { locale } = useLocale()
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-brand-soft text-brand-text">
        <Icon className="size-5" />
      </span>
      <span lang={locale} className="min-w-0">
        <span className="block text-title-s">{title}</span>
        {sub && <span className="block text-caption text-faint">{sub}</span>}
      </span>
    </li>
  )
}

/** RSVP card (desktop) + sticky bottom bar (phones). */
function RsvpPanel({ event }: { event: EventResponse }) {
  const { t, locale } = useLocale()
  const { rsvp, set } = useRsvp(event)
  const [reportOpen, setReportOpen] = useState(false)
  // Mounted on the first tap, then kept so the close animation still plays
  const [reportUsed, setReportUsed] = useState(false)
  const friends = event.friendsGoing
  return (
    <>
      <aside className="flex animate-enter flex-col gap-4 rounded-[24px] border border-line bg-surface p-5 shadow-sm [animation-delay:120ms] lg:sticky lg:top-7">
        {event.goingCount + event.interestedCount > 0 ? (
          <dl className="flex gap-6">
            <Stat value={event.goingCount} label={t({ en: "going", km: "នឹងទៅ" })} />
            <Stat value={event.interestedCount} label={t({ en: "interested", km: "ចាប់អារម្មណ៍" })} />
          </dl>
        ) : (
          <p lang={locale} className="flex min-h-[52px] items-center text-title-m text-foreground">
            {t(BE_FIRST)}
          </p>
        )}
        <RsvpToggle value={rsvp} onTap={set} size="lg" className="hidden lg:grid" />
        {/* Always present (reserved height) so an RSVP tap never shifts the panel */}
        <p
          lang={locale}
          aria-live="polite"
          className={cn(
            "-mt-2 min-h-5 text-caption transition-opacity duration-standard",
            rsvp === "going" ? "text-success opacity-100" : rsvp ? "text-muted-foreground opacity-100" : "opacity-0",
          )}
        >
          {rsvp === "going"
            ? t({ en: "You’re going · we’ll remind you before it starts", km: "អ្នកនឹងទៅ · យើងនឹងរំលឹកអ្នក" })
            : rsvp === "interested"
              ? t({ en: "Interested · we’ll keep you posted", km: "ចាប់អារម្មណ៍ · យើងនឹងប្រាប់អ្នក" })
              : "\u00a0"}
        </p>
        {event.friendsGoingCount > 0 && (
          <div>
            <h3 lang={locale} className="text-title-s">
              {t({ en: "Friends going", km: "មិត្តភក្តិនឹងទៅ" })} · {event.friendsGoingCount}
            </h3>
            <ul className="mt-2 flex flex-col gap-2">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center gap-2.5 text-body-m">
                  <UserAvatar src={f.avatarUrl} name={f.displayName} alt="" size={32} />
                  <Link href={`/u/${f.username}`} className="hover:underline">
                    {f.displayName}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2">
          <ShareDialog url={`/events/${event.id}`} title={event.title}>
            <Button variant="secondary" className="flex-1 press" lang={locale}>
              <Send /> {t({ en: "Share", km: "ចែករំលែក" })}
            </Button>
          </ShareDialog>
          {!event.isMine && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t({ en: "Report this event", km: "រាយការណ៍ព្រឹត្តិការណ៍នេះ" })}
                onClick={() => {
                  setReportUsed(true)
                  setReportOpen(true)
                }}
              >
                <Flag />
              </Button>
              {/* Reports have no "event" target: the host account is reported, with the event as context */}
              {reportUsed && (
                <Suspense fallback={null}>
                  <ReportDialog
                    open={reportOpen}
                    onOpenChange={setReportOpen}
                    target={{ type: "user", id: event.host.id, label: event.title }}
                  />
                </Suspense>
              )}
            </>
          )}
        </div>
        {event.isMine && <HostActions event={event} />}
      </aside>
      {/* Phones / tablets: sticky RSVP bar (above the floating bottom nav) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:bottom-0 lg:hidden">
        <p lang={locale} className="mb-2 text-caption text-faint">
          {t(countsLine(event))}
        </p>
        <RsvpToggle value={rsvp} onTap={set} />
      </div>
    </>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  const { locale } = useLocale()
  return (
    <div>
      {/* key → the number pops when it changes */}
      <dd key={value} className="animate-pop text-h3 tabular-nums">
        {fullNumber(value)}
      </dd>
      <dt lang={locale} className="text-caption text-faint">
        {label}
      </dt>
    </div>
  )
}

function HostActions({ event }: { event: EventResponse }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const invalidate = useInvalidate()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  async function cancel() {
    setBusy(true)
    try {
      await api.events.cancel(event.id)
      toast.success(t({ en: "Event cancelled", km: "បានលុបចោលព្រឹត្តិការណ៍" }), {
        description: t({ en: "It no longer shows on Zolie.", km: "វាលែងបង្ហាញនៅលើ Zolie ទៀតហើយ។" }),
      })
      setOpen(false)
      void invalidate("events")
      router.push("/events")
      void mutate(eventKey(event.id), undefined, { revalidate: false })
    } catch (e) {
      toast.error(t({ en: "Couldn’t cancel the event", km: "មិនអាចលុបចោលព្រឹត្តិការណ៍បានទេ" }), {
        description: errorMessage(e, locale),
      })
      setBusy(false)
    }
  }

  return (
    <div className="flex gap-2 border-t border-line pt-4">
      <Button variant="outline" className="flex-1 press" asChild lang={locale}>
        <Link href={`/events/${event.id}/edit`}>
          <Pencil /> {t({ en: "Edit", km: "កែ" })}
        </Link>
      </Button>
      <Button variant="destructive-soft" className="flex-1 press" onClick={() => setOpen(true)} lang={locale}>
        <Trash2 /> {t({ en: "Cancel event", km: "លុបចោល" })}
      </Button>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle lang={locale}>{t({ en: "Cancel this event?", km: "លុបចោលព្រឹត្តិការណ៍នេះ?" })}</DialogTitle>
            <DialogDescription lang={locale}>
              {t({
                en: `“${event.title}” will disappear for everyone, including the ${event.goingCount} people going. This can’t be undone.`,
                km: `«${event.title}» នឹងបាត់សម្រាប់អ្នកទាំងអស់គ្នា។ មិនអាចត្រឡប់វិញបានទេ។`,
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={busy}>
                {t({ en: "Keep it", km: "រក្សាទុក" })}
              </Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => void cancel()} disabled={busy}>
              {t({ en: "Cancel event", km: "លុបចោល" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Guest list: GET /events/{id}/attendees?status=going|interested, cursor paged. */
function GuestList({ event }: { event: EventResponse }) {
  const { t, locale } = useLocale()
  const [status, setStatus] = useState<RsvpStatus>("going")
  const [open, setOpen] = useState(false)
  // The first few faces inline; the full paged list in a dialog
  const preview = useApi(["event-attendees-preview", event.id, event.goingCount], () =>
    api.events.attendees(event.id, "going", { limit: 8 }),
  )
  const faces = preview.data?.items ?? []
  if (event.goingCount + event.interestedCount === 0) return null
  return (
    <section aria-labelledby="guests-h" className="rounded-[24px] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="guests-h" lang={locale} className="flex items-center gap-2 text-title-l">
          <Users className="size-5 text-brand-text" /> {t({ en: "Guest list", km: "បញ្ជីភ្ញៀវ" })}
        </h2>
        <Button variant="link" size="sm" onClick={() => setOpen(true)} lang={locale}>
          {t({ en: "See all", km: "មើលទាំងអស់" })}
        </Button>
      </div>
      {!event.showGuestList && (
        <p lang={locale} className="mt-1 text-caption text-faint">
          {t({ en: "Only you can see this list.", km: "មានតែអ្នកទេដែលអាចមើលបញ្ជីនេះ។" })}
        </p>
      )}
      <ul className="mt-3 flex flex-wrap gap-2">
        {preview.isLoading
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="size-10 rounded-full" />)
          : faces.map((u) => (
              <li key={u.id} className="animate-scale-in">
                <Link href={`/u/${u.username}`} title={u.displayName}>
                  <UserAvatar src={u.avatarUrl} name={u.displayName} alt={u.displayName} size={40} />
                </Link>
              </li>
            ))}
        {!preview.isLoading && faces.length === 0 && (
          <li lang={locale} className="text-body-s text-muted-foreground">
            {t({ en: "No one has said they’re going yet.", km: "មិនទាន់មាននរណានិយាយថានឹងទៅទេ។" })}
          </li>
        )}
      </ul>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md" className="gap-2">
          <DialogHeader className="pb-3">
            <DialogTitle lang={locale}>{t({ en: "Guest list", km: "បញ្ជីភ្ញៀវ" })}</DialogTitle>
            <DialogDescription className="sr-only">{event.title}</DialogDescription>
            <SegmentedTabs
              className="mt-2"
              stretch
              ariaLabel={t({ en: "Guest list", km: "បញ្ជីភ្ញៀវ" })}
              value={status}
              onChange={setStatus}
              items={[
                {
                  id: "going",
                  label: `${t({ en: "Going", km: "នឹងទៅ" })} · ${fullNumber(event.goingCount)}`,
                  lang: locale,
                },
                {
                  id: "interested",
                  label: `${t({ en: "Interested", km: "ចាប់អារម្មណ៍" })} · ${fullNumber(event.interestedCount)}`,
                  lang: locale,
                },
              ]}
            />
          </DialogHeader>
          <div className="-mx-2 min-h-[240px]">
            {open && <AttendeeList key={status} eventId={event.id} status={status} />}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}

function AttendeeList({ eventId, status }: { eventId: string; status: RsvpStatus }) {
  const { t, locale } = useLocale()
  const list = useCursorList(["event-attendees", eventId, status], (cursor) =>
    api.events.attendees(eventId, status, { cursor, limit: 30 }),
  )
  if (list.isLoading) {
    return (
      <div className="flex flex-col gap-3 p-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-3.5 w-40 rounded-full" />
          </div>
        ))}
      </div>
    )
  }
  if (list.error && list.items.length === 0) {
    return <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
  }
  if (list.items.length === 0) {
    return (
      <p lang={locale} className="p-6 text-center text-body-m text-muted-foreground">
        {t({ en: "No one here yet.", km: "មិនទាន់មាននរណាម្នាក់ទេ។" })}
      </p>
    )
  }
  return (
    <>
      <ul className="flex flex-col">
        {list.items.map((u) => (
          <li key={u.id} className="animate-fade-in">
            <Link
              href={`/u/${u.username}`}
              className="flex items-center gap-3 rounded-[14px] px-3 py-2 outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={40} />
              <span className="min-w-0">
                <span className="block truncate text-title-s">{u.displayName}</span>
                <span className="block truncate text-caption text-faint">@{u.username}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
    </>
  )
}
