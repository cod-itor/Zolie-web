/**
 * Sneh (dating, 18+): cache keys, fetchers and pure helpers shared by the Sneh screens.
 * Keys other areas read (eligibility) live in keys.ts; the rest are area-private.
 */
import { api } from "@/lib/api"
import { keys } from "@/lib/api/keys"
import type { Copy, Locale } from "@/lib/i18n/locale"
import type {
  DatingCardResponse,
  DiscoveryResponse,
  EligibilityResponse,
  Gender,
  InterestResponse,
  LookingFor,
} from "@/types/api"

export const snehKeys = {
  eligibility: keys.datingEligibility,
  profile: ["dating-profile"] as const,
  preferences: ["dating-preferences"] as const,
  prompts: ["dating-prompts"] as const,
  interests: ["interests"] as const,
  discovery: ["dating-discovery"] as const,
  likes: ["dating-likes-received"] as const,
  likesCount: ["dating-likes-count"] as const,
  intros: ["dating-intros-received"] as const,
  matches: ["dating-matches"] as const,
}

export const fetchEligibility = () => api.dating.eligibility()

export const GENDERS: { id: Gender; label: Copy; plural: Copy }[] = [
  { id: "woman", label: { en: "Woman", km: "ស្ត្រី" }, plural: { en: "Women", km: "ស្ត្រី" } },
  { id: "man", label: { en: "Man", km: "បុរស" }, plural: { en: "Men", km: "បុរស" } },
  { id: "nonbinary", label: { en: "Non-binary", km: "មិនកំណត់ភេទ" }, plural: { en: "Non-binary people", km: "មិនកំណត់ភេទ" } },
  { id: "other", label: { en: "Other", km: "ផ្សេងៗ" }, plural: { en: "Others", km: "ផ្សេងៗ" } },
]

export const LOOKING_FOR: { id: LookingFor; label: Copy }[] = [
  { id: "relationship", label: { en: "A relationship", km: "ទំនាក់ទំនងស្នេហា" } },
  { id: "casual", label: { en: "Something casual", km: "អ្វីមួយសាមញ្ញ" } },
  { id: "friends", label: { en: "New friends", km: "មិត្តភក្តិថ្មី" } },
  { id: "not_sure", label: { en: "Not sure yet", km: "មិនទាន់ប្រាកដ" } },
]

export const genderLabel = (g: Gender | null): Copy | null => GENDERS.find((x) => x.id === g)?.label ?? null
export const lookingForLabel = (l: LookingFor | null): Copy | null => LOOKING_FOR.find((x) => x.id === l)?.label ?? null

export const interestName = (i: InterestResponse, locale: Locale) => (locale === "km" && i.nameKm ? i.nameKm : i.nameEn)

/** "Sophea, 25" — the age is hidden when the person turned "show age" off. */
export const nameAge = (c: Pick<DatingCardResponse, "displayName" | "age">) =>
  c.age != null ? `${c.displayName}, ${c.age}` : c.displayName

/** Where the eligibility check sends someone. null = they may use Sneh. */
export function gateTarget(
  e: EligibilityResponse,
  allow: readonly NonNullable<EligibilityResponse["reason"]>[] = [],
): "under-18" | "welcome" | "inactive" | null {
  if (e.eligible || !e.reason || allow.includes(e.reason)) return null
  if (e.reason === "under_18") return "under-18"
  if (e.reason === "no_profile") return "welcome"
  return "inactive"
}

/**
 * Today's stack: the discovery cards minus the ones acted on in this visit
 * (the server excludes them too, but its answer is only refetched when the stack runs out).
 */
export function remainingCards(d: DiscoveryResponse | undefined, acted: ReadonlySet<string>) {
  return (d?.items ?? []).filter((c) => !acted.has(c.userId))
}

/**
 * Picks left, counting decisions this response doesn't know about yet: cards I acted on that are still
 * in it. After a refetch (or a poll) the server has counted them and left them out, so nothing is
 * subtracted twice.
 */
export function picksLeftNow(d: DiscoveryResponse | undefined, acted: ReadonlySet<string>) {
  const pending = (d?.items ?? []).filter((c) => acted.has(c.userId)).length
  return Math.max(0, (d?.picksLeft ?? 0) - pending)
}

/** "New picks in 3h 20m" — hours/minutes until `nextPicksAt`. */
export function untilLabel(iso: string | null, now: number): Copy | null {
  if (!iso) return null
  const ms = Math.max(0, Date.parse(iso) - now)
  const h = Math.floor(ms / 3_600_000)
  const m = Math.max(1, Math.ceil((ms % 3_600_000) / 60_000))
  const en = h > 0 ? `${h}h ${m}m` : `${m}m`
  const km = h > 0 ? `${h} ម៉ោង ${m} នាទី` : `${m} នាទី`
  return { en, km }
}

export const MAX_PHOTOS = 6
export const MAX_PROMPTS = 3
export const MAX_PROMPT_ANSWER = 300
export const MAX_INTRO = 500
export const DAILY_PICKS = 5
