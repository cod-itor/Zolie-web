import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"

/** 1203 -> "1,203", 1240 -> "1.2K", 12400 -> "12.4K", 1_500_000 -> "1.5M" */
export function compactNumber(n: number): string {
  if (n < 10_000) return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n)
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, "")}K`
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
}

export function fullNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n)
}

/** Reference "now". In demo mode it's fixed so the UI matches the design. */
export function getNow(): number {
  return USE_MOCKS ? DEMO_NOW : Date.now()
}

const DAY = 86_400_000
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
/** Everything is shown in Cambodia time, so server and browser always agree. */
const TZ_OFFSET_MS = 7 * 3_600_000

function local(input: string | number) {
  const d = new Date(new Date(input).getTime() + TZ_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    date: d.getUTCDate(),
    day: d.getUTCDay(),
    hours: d.getUTCHours(),
    minutes: d.getUTCMinutes(),
  }
}

/** Short relative time: "now", "5m", "2h", "3d", "12 Nov" (long: "5m ago", "Yesterday") */
export function timeAgo(iso: string, now = getNow(), long = false): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const m = Math.floor(diff / 60_000)
  if (m < 1) return long ? "Just now" : "now"
  if (m < 60) return long ? `${m}m ago` : `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return long ? `${h}h ago` : `${h}h`
  if (diff < 7 * DAY) {
    const d = Math.floor(diff / DAY)
    if (long) return d === 1 ? "Yesterday" : WEEKDAYS[local(iso).day]
    return `${d}d`
  }
  return shortDate(iso)
}

/** Chat list label: "2m", "3h", "Mon", "12 Nov" */
export function chatTime(iso: string, now = getNow()): string {
  const diff = now - new Date(iso).getTime()
  if (diff < 3_600_000) return `${Math.max(1, Math.floor(diff / 60_000))}m`
  if (diff < DAY) return `${Math.floor(diff / 3_600_000)}h`
  if (diff < 7 * DAY) return WEEKDAYS[local(iso).day]
  return shortDate(iso)
}

export function shortDate(iso: string): string {
  const d = local(iso)
  return `${d.date} ${MONTHS[d.month]}`
}

export function clockTime(iso: string): string {
  const { hours: h, minutes } = local(iso)
  return `${((h + 11) % 12) + 1}:${minutes.toString().padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}

/** "9:41" used under chat bubbles */
export function bubbleTime(iso: string): string {
  const d = local(iso)
  return `${d.hours}:${d.minutes.toString().padStart(2, "0")}`
}

export function eventDateParts(iso: string) {
  const d = local(iso)
  return {
    month: MONTHS[d.month].toUpperCase(),
    day: d.date.toString().padStart(2, "0"),
    weekday: WEEKDAYS[d.day],
    label: `${WEEKDAYS[d.day]} ${d.date} ${MONTHS[d.month]}`,
    time: clockTime(iso),
  }
}

export function monthYear(iso: string): string {
  const d = local(iso)
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.month]} ${d.year}`
}

/** 48000 -> "0:48" */
export function duration(ms: number): string {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`
}

export function greeting(now = getNow()): string {
  const h = local(now).hours
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}

export function todayLabel(now = getNow()): string {
  const d = local(now)
  return `${WEEKDAYS[d.day]} ${d.date} ${MONTHS[d.month]}`
}

const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/
export function hasKhmer(text: string) {
  return KHMER.test(text)
}
