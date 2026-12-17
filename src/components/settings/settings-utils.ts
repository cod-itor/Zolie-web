/**
 * Pure helpers for settings (no React → unit-testable).
 */
import type {
  AudienceRule,
  MeResponse,
  NotificationPreferencesResponse,
  SettingsResponse,
  UpdateProfileRequest,
  UpdateSettingsRequest,
} from "@/types/api"

export type Copy = { en: string; km: string }

/** Optimistically apply a settings patch to `me` (isPrivate also flips accountType). */
export function applySettings(me: MeResponse, patch: UpdateSettingsRequest): MeResponse {
  return {
    ...me,
    settings: { ...me.settings, ...patch },
    accountType: patch.isPrivate === undefined ? me.accountType : patch.isPrivate ? "private" : "public",
  }
}

/** Undo only the fields a failed patch touched (other changes made meanwhile survive). */
export function revertSettings(me: MeResponse, before: SettingsResponse, patch: UpdateSettingsRequest): MeResponse {
  const restored: Partial<SettingsResponse> = {}
  for (const k of Object.keys(patch) as (keyof SettingsResponse)[]) {
    ;(restored as Record<string, unknown>)[k] = before[k]
  }
  return applySettings(me, restored)
}

/** Server answer wins. */
export function reconcileSettings(me: MeResponse, s: SettingsResponse): MeResponse {
  return { ...me, settings: s, accountType: s.isPrivate ? "private" : "public" }
}

export const AUDIENCE_OPTIONS: { value: AudienceRule; label: Copy }[] = [
  { value: "everyone", label: { en: "Everyone", km: "គ្រប់គ្នា" } },
  { value: "followers", label: { en: "Followers", km: "អ្នកតាមដាន" } },
  { value: "nobody", label: { en: "Nobody", km: "គ្មាននរណា" } },
]

// ── Notification pause ────────────────────────────────────────────

export const PAUSE_OPTIONS: { hours: number; label: Copy }[] = [
  { hours: 1, label: { en: "1 hour", km: "១ ម៉ោង" } },
  { hours: 8, label: { en: "8 hours", km: "៨ ម៉ោង" } },
  { hours: 24, label: { en: "24 hours", km: "២៤ ម៉ោង" } },
  { hours: 24 * 7, label: { en: "1 week", km: "១ សប្តាហ៍" } },
]

export const pauseUntil = (hours: number, now = Date.now()) => new Date(now + hours * 3_600_000).toISOString()

/**
 * The backend ignores `pausedUntil: null` and clears the pause when the date is in the past,
 * so "resume" sends the Unix epoch.
 */
export const RESUME_PAUSE = new Date(0).toISOString()

export function isPaused(p: Pick<NotificationPreferencesResponse, "pausedUntil">, now = Date.now()) {
  return !!p.pausedUntil && Date.parse(p.pausedUntil) > now
}

// ── Edit profile ──────────────────────────────────────────────────

export const PROFILE_LIMITS = { displayName: 50, khmerName: 50, bio: 300, city: 80, websiteUrl: 200, places: 6 }
export const USERNAME_RE = /^[a-z0-9._]{3,30}$/
const WEBSITE_RE = /^(https?:\/\/)?[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/[\w\-./?%&=#~+]*)?$/i

export interface ProfileDraft {
  displayName: string
  khmerName: string
  username: string
  bio: string
  websiteUrl: string
  city: string
  favoritePlaceIds: string[]
}

export type ProfileErrors = Partial<Record<keyof ProfileDraft, Copy>>

export function draftFromMe(me: MeResponse): ProfileDraft {
  return {
    displayName: me.displayName,
    khmerName: me.khmerName ?? "",
    username: me.username,
    bio: me.bio ?? "",
    websiteUrl: me.websiteUrl ?? "",
    city: me.city ?? "",
    favoritePlaceIds: me.favoritePlaces.map((p) => p.id),
  }
}

export function validateProfile(d: ProfileDraft): ProfileErrors {
  const e: ProfileErrors = {}
  if (!d.displayName.trim()) e.displayName = { en: "Add your name", km: "បញ្ចូលឈ្មោះរបស់អ្នក" }
  else if (d.displayName.trim().length > PROFILE_LIMITS.displayName)
    e.displayName = { en: "Use 50 characters or fewer", km: "ប្រើមិនលើស ៥០ តួអក្សរ" }
  if (d.khmerName.trim().length > PROFILE_LIMITS.khmerName)
    e.khmerName = { en: "Use 50 characters or fewer", km: "ប្រើមិនលើស ៥០ តួអក្សរ" }
  const u = d.username.trim().toLowerCase()
  if (!USERNAME_RE.test(u))
    e.username = {
      en: "3–30 lowercase letters, numbers, dots or underscores",
      km: "អក្សរតូច លេខ ចំណុច ឬ _ ពី ៣ ដល់ ៣០ តួ",
    }
  if (d.bio.length > PROFILE_LIMITS.bio) e.bio = { en: "Keep it under 300 characters", km: "សូមសរសេរក្រោម ៣០០ តួអក្សរ" }
  if (d.city.trim().length > PROFILE_LIMITS.city) e.city = { en: "Too long", km: "វែងពេក" }
  if (d.websiteUrl.trim() && !WEBSITE_RE.test(d.websiteUrl.trim()))
    e.websiteUrl = { en: "Enter a website like zolie.app", km: "បញ្ចូលគេហទំព័រ ដូចជា zolie.app" }
  if (d.favoritePlaceIds.length > PROFILE_LIMITS.places)
    e.favoritePlaceIds = { en: "Pick up to 6 places", km: "ជ្រើសរើសបានរហូតដល់ ៦ កន្លែង" }
  return e
}

/** Only the fields that changed (the backend treats a missing field as "keep"). Empty strings clear. */
export function profilePatch(me: MeResponse, d: ProfileDraft): UpdateProfileRequest {
  const before = draftFromMe(me)
  const out: UpdateProfileRequest = {}
  const str = (k: "displayName" | "khmerName" | "bio" | "websiteUrl" | "city") => {
    const v = k === "bio" ? d[k] : d[k].trim()
    if (v !== (k === "bio" ? before[k] : before[k].trim())) out[k] = v
  }
  str("displayName")
  str("khmerName")
  str("bio")
  str("websiteUrl")
  str("city")
  const u = d.username.trim().toLowerCase()
  if (u !== before.username) out.username = u
  const samePlaces =
    d.favoritePlaceIds.length === before.favoritePlaceIds.length &&
    d.favoritePlaceIds.every((id, i) => id === before.favoritePlaceIds[i])
  if (!samePlaces) out.favoritePlaceIds = d.favoritePlaceIds
  return out
}

// ── Deletion ──────────────────────────────────────────────────────

/** Whole days left until `deleteAfter` (never negative). */
export function daysUntil(iso: string, now = Date.now()) {
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / 86_400_000))
}

// ── Devices ───────────────────────────────────────────────────────

export function deviceKind(platform: string | null): "phone" | "tablet" | "computer" {
  const p = (platform ?? "").toLowerCase()
  if (/ipad|tablet/.test(p)) return "tablet"
  if (/android|ios|iphone|phone/.test(p)) return "phone"
  return "computer"
}
