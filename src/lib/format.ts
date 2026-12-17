/**
 * Number and date formatting shared by every screen.
 *
 * Dates are always shown in Cambodia time (UTC+7) and formatted by hand (no Intl), so the
 * server HTML and the browser render exactly the same text (no hydration mismatch) and Khmer
 * gets Khmer month/weekday names and Khmer digits. Pass the UI locale from useLocale().
 *
 *   shortDate(iso, locale)       "19 Dec"            / "១៩ ធ្នូ"
 *   dayLabel(iso, locale)        "Sat 19 Dec"        / "សៅរ៍ ១៩ ធ្នូ"
 *   longDate(iso, locale)        "Saturday 19 December 2026" / "ថ្ងៃសៅរ៍ ទី១៩ ខែធ្នូ ឆ្នាំ២០២៦"
 *   monthYear(iso, locale)       "December 2026"     / "ធ្នូ ២០២៦"
 *   clockTime(iso, locale)       "2:22 PM"           / "២:២២ ល្ងាច"
 *   dateTime(iso, locale)        "Sat 19 Dec · 2:22 PM"
 *   timeAgo(iso, now, long, locale)  "2h" / "2h ago" / "២ម៉ោង"
 */
import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"

export type Locale = "en" | "km"

const KM_DIGITS = "០១២៣៤៥៦៧៨៩"
/** 2026 → ២០២៦ */
export const kmDigits = (v: string | number) => String(v).replace(/\d/g, (d) => KM_DIGITS[Number(d)])
const num = (v: string | number, locale: Locale) => (locale === "km" ? kmDigits(v) : String(v))

/** 1203 -> "1,203", 1240 -> "1.2K", 12400 -> "12.4K", 1_500_000 -> "1.5M" */
export function compactNumber(n: number): string {
  if (n < 10_000) return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n)
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, "")}K`
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
}

export function fullNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(n)
}

/** Reference "now". Demo mode uses a fixed clock so the demo data reads like the design. */
export function getNow(): number {
  return USE_MOCKS ? DEMO_NOW : Date.now()
}

const DAY = 86_400_000
const WEEKDAYS = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  km: ["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"],
}
const WEEKDAYS_LONG = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  km: WEEKDAYS.km,
}
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  km: ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"],
}
const MONTHS_LONG = {
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  km: MONTHS.km,
}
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
export function timeAgo(iso: string, now = getNow(), long = false, locale: Locale = "en"): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const m = Math.floor(diff / 60_000)
  const km = locale === "km"
  if (m < 1) return km ? "ឥឡូវនេះ" : long ? "Just now" : "now"
  if (m < 60) return km ? `${kmDigits(m)}នាទី${long ? "មុន" : ""}` : long ? `${m}m ago` : `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return km ? `${kmDigits(h)}ម៉ោង${long ? "មុន" : ""}` : long ? `${h}h ago` : `${h}h`
  if (diff < 7 * DAY) {
    const d = Math.floor(diff / DAY)
    if (long) return d === 1 ? (km ? "ម្សិលមិញ" : "Yesterday") : WEEKDAYS[locale][local(iso).day]
    return km ? `${kmDigits(d)}ថ្ងៃ` : `${d}d`
  }
  return shortDate(iso, locale, now)
}

/** Chat list label: "2m", "3h", "Mon", "12 Nov" */
export function chatTime(iso: string, now = getNow(), locale: Locale = "en"): string {
  const diff = now - new Date(iso).getTime()
  if (diff < 3_600_000) {
    const m = Math.max(1, Math.floor(diff / 60_000))
    return locale === "km" ? `${kmDigits(m)}នាទី` : `${m}m`
  }
  if (diff < DAY) {
    const h = Math.floor(diff / 3_600_000)
    return locale === "km" ? `${kmDigits(h)}ម៉ោង` : `${h}h`
  }
  if (diff < 7 * DAY) return WEEKDAYS[locale][local(iso).day]
  return shortDate(iso, locale, now)
}

/**
 * "19 Dec" / "១៩ ធ្នូ". Pass `now` to add the year for dates outside the current year
 * (only from the browser — reading the clock while rendering would break prerendering).
 */
export function shortDate(iso: string, locale: Locale = "en", now?: number): string {
  const d = local(iso)
  const year = now !== undefined && d.year !== local(now).year ? ` ${num(d.year, locale)}` : ""
  return `${num(d.date, locale)} ${MONTHS[locale][d.month]}${year}`
}

/** "Sat 19 Dec" / "សៅរ៍ ១៩ ធ្នូ" */
export function dayLabel(iso: string, locale: Locale = "en"): string {
  const d = local(iso)
  return `${WEEKDAYS[locale][d.day]} ${num(d.date, locale)} ${MONTHS[locale][d.month]}`
}

/** "Saturday 19 December 2026" / "ថ្ងៃសៅរ៍ ទី១៩ ខែធ្នូ ឆ្នាំ២០២៦" */
export function longDate(iso: string, locale: Locale = "en"): string {
  const d = local(iso)
  if (locale === "km")
    return `ថ្ងៃ${WEEKDAYS_LONG.km[d.day]} ទី${kmDigits(d.date)} ខែ${MONTHS_LONG.km[d.month]} ឆ្នាំ${kmDigits(d.year)}`
  return `${WEEKDAYS_LONG.en[d.day]} ${d.date} ${MONTHS_LONG.en[d.month]} ${d.year}`
}

/** "2:22 PM" / "២:២២ ល្ងាច" — the same style everywhere */
export function clockTime(iso: string, locale: Locale = "en"): string {
  const { hours: h, minutes } = local(iso)
  const hh = ((h + 11) % 12) + 1
  const mm = minutes.toString().padStart(2, "0")
  if (locale === "km") return `${kmDigits(hh)}:${kmDigits(mm)} ${h < 12 ? "ព្រឹក" : "ល្ងាច"}`
  return `${hh}:${mm} ${h < 12 ? "AM" : "PM"}`
}

/** "Sat 19 Dec · 2:22 PM" */
export function dateTime(iso: string, locale: Locale = "en"): string {
  return `${dayLabel(iso, locale)} · ${clockTime(iso, locale)}`
}

/** "9:41" under chat bubbles (24h) */
export function bubbleTime(iso: string, locale: Locale = "en"): string {
  const d = local(iso)
  return num(`${d.hours}:${d.minutes.toString().padStart(2, "0")}`, locale)
}

export function eventDateParts(iso: string, locale: Locale = "en") {
  const d = local(iso)
  return {
    month: locale === "km" ? MONTHS.km[d.month] : MONTHS.en[d.month].toUpperCase(),
    day: num(d.date.toString().padStart(2, "0"), locale),
    weekday: WEEKDAYS[locale][d.day],
    label: dayLabel(iso, locale),
    time: clockTime(iso, locale),
  }
}

/** "December 2026" / "ធ្នូ ២០២៦" */
export function monthYear(iso: string, locale: Locale = "en"): string {
  const d = local(iso)
  return `${MONTHS_LONG[locale][d.month]} ${num(d.year, locale)}`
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

export function todayLabel(now = getNow(), locale: Locale = "en"): string {
  return dayLabel(new Date(now).toISOString(), locale)
}

const KHMER = /[ក-៿᧠-᧿]/
export function hasKhmer(text: string) {
  return KHMER.test(text)
}
