import type { InsightsRange, InsightsResponse } from "@/types/api"

import { photo } from "./users"

/** The 14 days drawn in the Figma chart (2–15 Nov) */
const LAST_14 = [900, 1050, 860, 1320, 1640, 1430, 1860, 1700, 2080, 2350, 2140, 2620, 2510, 2890]

/** Older days for the 28/90-day views — a gentle climb with some day-to-day wobble */
function olderDays(count: number, from: number, to: number) {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 1 : i / (count - 1)
    const base = from + (to - from) * t
    const wobble = Math.sin(i * 1.9) * 0.09 + Math.sin(i * 0.7) * 0.05
    return Math.round((base * (1 + wobble)) / 10) * 10
  })
}

function series(days: InsightsRange) {
  if (days === 7) return LAST_14.slice(7)
  if (days === 14) return LAST_14
  return [...olderDays(days - 14, days === 28 ? 640 : 430, 880), ...LAST_14]
}

const END = Date.parse("2026-11-15T00:00:00+07:00")
const DAY = 86_400_000
/** ISO date in Cambodia time, e.g. 2026-11-02T00:00:00+07:00 */
const isoDay = (ms: number) => new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10) + "T00:00:00+07:00"

const TOTALS: Record<
  InsightsRange,
  [reached: number, reachedPct: number, visits: number, visitsPct: number, follows: number, followsPct: number]
> = {
  7: [13_940, 11, 1_904, 6, 97, 15],
  14: [24_810, 18, 3_412, 9, 186, 24],
  28: [31_900, 22, 5_870, 12, 311, 19],
  90: [61_200, 35, 14_820, 21, 902, -4],
}

const SCALE: Record<InsightsRange, number> = { 7: 0.56, 14: 1, 28: 1.28, 90: 2.1 }

export function insightsFor(range: InsightsRange): InsightsResponse {
  const values = series(range)
  const [reached, reachedPct, visits, visitsPct, follows, followsPct] = TOTALS[range]
  const s = SCALE[range]
  return {
    rangeDays: range,
    accountsReached: { value: reached, change: reachedPct, spark: values.slice(-8) },
    profileVisits: { value: visits, change: visitsPct, spark: [120, 150, 135, 190, 175, 230, 210, 260] },
    newFollowers: { value: follows, change: followsPct, spark: [8, 11, 9, 14, 12, 17, 15, 19] },
    daily: values.map((reachedOnDay, i) => ({
      date: isoDay(END - (values.length - 1 - i) * DAY),
      reached: reachedOnDay,
    })),
    topPosts: [
      {
        id: "p_angkor",
        title: "Sunrise at Angkor with @dara.pp 🌅",
        thumbUrl: photo("angkor-sunset"),
        type: "photo",
        reactions: Math.round(1_204 * s),
        comments: Math.round(86 * s),
        reached: Math.round(9_820 * s),
      },
      {
        id: "p_kuyteav",
        title: "Breakfast tour, part 2 🍜",
        thumbUrl: photo("kuyteav"),
        type: "carousel",
        reactions: Math.round(840 * s),
        comments: Math.round(52 * s),
        reached: Math.round(6_104 * s),
      },
      {
        id: "p_video",
        title: "Boats coming home, Kampot",
        thumbUrl: photo("kampot-boats"),
        type: "video",
        reactions: Math.round(512 * s),
        comments: Math.round(21 * s),
        reached: Math.round(4_377 * s),
      },
    ],
    viewerLocations: [
      { place: "Phnom Penh", percent: 48 },
      { place: "Siem Reap", percent: 17 },
      { place: "Battambang", percent: 9 },
      { place: "Kampot", percent: 7 },
      { place: "Other", percent: 19 },
    ],
  }
}
