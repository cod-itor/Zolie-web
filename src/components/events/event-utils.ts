/**
 * Pure helpers for events: labels, date windows for the list filters, the RSVP reducer used
 * for optimistic updates, and the shared fetcher for one event (same key + fetcher everywhere,
 * so a hover prefetch warms the detail page).
 */
import { api } from "@/lib/api"
import { keys } from "@/lib/api/keys"
import { eventDateParts, longDate } from "@/lib/format"
import type { Copy, Locale } from "@/lib/i18n/locale"
import type { EventCategory, EventResponse, PlaceResponse, RsvpStatus } from "@/types/api"

export const CATEGORIES: { id: EventCategory; emoji: string; label: Copy }[] = [
  { id: "festival", emoji: "🎉", label: { en: "Festival", km: "ពិធីបុណ្យ" } },
  { id: "music", emoji: "🎵", label: { en: "Music", km: "តន្ត្រី" } },
  { id: "food", emoji: "🍜", label: { en: "Food", km: "អាហារ" } },
  { id: "sports", emoji: "🏸", label: { en: "Sports", km: "កីឡា" } },
  { id: "market", emoji: "🛍️", label: { en: "Market", km: "ផ្សារ" } },
  { id: "community", emoji: "🤝", label: { en: "Community", km: "សហគមន៍" } },
  { id: "other", emoji: "✨", label: { en: "Other", km: "ផ្សេងៗ" } },
]

export function categoryOf(id: EventCategory | null) {
  return CATEGORIES.find((c) => c.id === (id ?? "other")) ?? CATEGORIES[CATEGORIES.length - 1]
}

/** "Free" or the host's price note ("$12 · includes tastings"); never empty. */
export function priceLabel(e: Pick<EventResponse, "isFree" | "priceNote">): Copy {
  if (e.isFree) return { en: "Free", km: "ឥតគិតថ្លៃ" }
  const note = e.priceNote?.trim()
  return note ? { en: note, km: note } : { en: "Paid", km: "បង់ប្រាក់" }
}

export function placeName(p: PlaceResponse | null, locale: Locale): string | null {
  if (!p) return null
  return locale === "km" && p.nameKm ? p.nameKm : p.nameEn
}

/** "Sisowath Quay, Phnom Penh" — venue and place, whichever exist. */
export function whereLabel(e: Pick<EventResponse, "venueName" | "place">, locale: Locale): string | null {
  const parts = [e.venueName?.trim(), placeName(e.place, locale)].filter(Boolean)
  return parts.length ? parts.join(", ") : null
}

export const BE_FIRST: Copy = { en: "Be the first to go", km: "ក្លាយជាអ្នកដំបូងដែលទៅ" }

/** "12 going · 40 interested", leaving out zeros; an invitation instead of “0 going”. */
export function countsLine(e: Pick<EventResponse, "goingCount" | "interestedCount">): Copy {
  const en: string[] = []
  const km: string[] = []
  if (e.goingCount > 0) {
    en.push(`${e.goingCount} going`)
    km.push(`${e.goingCount} នាក់នឹងទៅ`)
  }
  if (e.interestedCount > 0) {
    en.push(`${e.interestedCount} interested`)
    km.push(`${e.interestedCount} នាក់ចាប់អារម្មណ៍`)
  }
  return en.length ? { en: en.join(" · "), km: km.join(" · ") } : BE_FIRST
}

/** Social proof line under an event card. */
export function friendsLine(e: EventResponse): Copy {
  const first = e.friendsGoing[0]?.displayName.split(" ")[0]
  if (e.friendsGoingCount === 0 || !first) return countsLine(e)
  if (e.friendsGoingCount === 1) return { en: `${first} is going`, km: `${first} នឹងទៅ` }
  const more = e.friendsGoingCount - 1
  return {
    en: `${first} and ${more} friend${more === 1 ? "" : "s"} going`,
    km: `${first} និងមិត្ត ${more} នាក់ទៀតនឹងទៅ`,
  }
}

// ── Dates (always shown in Phnom Penh time) ───────────────────────────

/** Event date parts from the shared SSR-deterministic helpers (Phnom Penh time, EN/KM). */
export function eventDate(iso: string, locale: Locale) {
  const p = eventDateParts(iso, locale)
  return { month: p.month, day: p.day, label: p.label, long: longDate(iso, locale), time: p.time }
}

/** "5:00 pm – 8:00 pm" (or "5:00 pm – Sun 29 Nov, 1:00 am" when it ends on another day). */
export function timeRange(startsAt: string, endsAt: string | null, locale: Locale): string {
  const s = eventDate(startsAt, locale)
  if (!endsAt) return s.time
  const e = eventDate(endsAt, locale)
  return e.label === s.label ? `${s.time} – ${e.time}` : `${s.time} – ${e.label}, ${e.time}`
}

// ── Date windows for the "When" filter ────────────────────────────────

export type When = "upcoming" | "today" | "weekend" | "week" | "month"

export const WHEN: { id: When; label: Copy }[] = [
  { id: "upcoming", label: { en: "Upcoming", km: "ខាងមុខ" } },
  { id: "today", label: { en: "Today", km: "ថ្ងៃនេះ" } },
  { id: "weekend", label: { en: "This weekend", km: "ចុងសប្តាហ៍នេះ" } },
  { id: "week", label: { en: "Next 7 days", km: "៧ ថ្ងៃខាងមុខ" } },
  { id: "month", label: { en: "Next 30 days", km: "៣០ ថ្ងៃខាងមុខ" } },
]

const DAY = 86_400_000
/** Cambodia is UTC+7 all year (no DST); filters use the local Phnom Penh day. */
const TZ = 7 * 3_600_000

/** Start of the Phnom Penh calendar day containing `ms`, as a UTC timestamp. */
function dayStart(ms: number) {
  return Math.floor((ms + TZ) / DAY) * DAY - TZ
}

/**
 * `from` / `to` (ISO) for GET /events. `from` is omitted when it would be "now" (the server
 * defaults to now), so the first page key stays stable between renders.
 */
export function whenRange(when: When, now: number): { from?: string; to?: string } {
  const today = dayStart(now)
  switch (when) {
    case "upcoming":
      return {}
    case "today":
      return { to: new Date(today + DAY).toISOString() }
    case "week":
      return { to: new Date(today + 7 * DAY).toISOString() }
    case "month":
      return { to: new Date(today + 30 * DAY).toISOString() }
    case "weekend": {
      // Day of week in Phnom Penh: 0 = Sunday … 6 = Saturday
      const dow = new Date(today + TZ).getUTCDay()
      const sat = dow === 0 ? today - DAY : today + ((6 - dow + 7) % 7) * DAY
      const end = sat + 2 * DAY
      const from = Math.max(sat, now)
      return { ...(from > now ? { from: new Date(from).toISOString() } : {}), to: new Date(end).toISOString() }
    }
  }
}

// ── RSVP ──────────────────────────────────────────────────────────────

/** Toggle semantics of the RSVP buttons: tapping the active status clears it. */
export function nextRsvp(current: RsvpStatus | null, tapped: RsvpStatus): RsvpStatus | null {
  return current === tapped ? null : tapped
}

/** Optimistic view of an event after changing my RSVP (counts adjusted, never below 0). */
export function applyRsvp(e: EventResponse, next: RsvpStatus | null): EventResponse {
  const prev = e.myRsvp
  if (prev === next) return e
  let going = e.goingCount
  let interested = e.interestedCount
  if (prev === "going") going--
  if (prev === "interested") interested--
  if (next === "going") going++
  if (next === "interested") interested++
  return { ...e, myRsvp: next, goingCount: Math.max(0, going), interestedCount: Math.max(0, interested) }
}

// ── Cache ─────────────────────────────────────────────────────────────

export const eventKey = (id: string) => keys.event(id)
export const fetchEvent = (id: string) => () => api.events.get(id)

/** Local key for one filtered list page set (area-private). */
export function eventsListKey(f: { when: When; category: EventCategory | null; placeId: string | null }) {
  return keys.events(`${f.when}|${f.category ?? "all"}|${f.placeId ?? "all"}`)
}

// ── Form helpers ──────────────────────────────────────────────────────

/** ISO instant → value for <input type="datetime-local"> in Phnom Penh time. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(new Date(iso).getTime() + TZ)
  return d.toISOString().slice(0, 16)
}

/** <input type="datetime-local"> value (Phnom Penh time) → ISO instant; "" → undefined. */
export function fromLocalInput(value: string): string | undefined {
  if (!value) return undefined
  const ms = Date.parse(`${value}:00Z`)
  if (Number.isNaN(ms)) return undefined
  return new Date(ms - TZ).toISOString()
}
