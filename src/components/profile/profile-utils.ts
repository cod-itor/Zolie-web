/**
 * Pure helpers for profiles, grids, follow lists and collections (no React → unit-testable).
 */
import type {
  CollectionResponse,
  CursorPage,
  PlaceResponse,
  PostResponse,
  ProfileResponse,
  ReelResponse,
  SavedItemResponse,
  UserSummaryResponse,
} from "@/types/api"

export type Copy = { en: string; km: string }

/** Area-private SWR keys (shared ones live in src/lib/api/keys.ts). First element names the resource. */
export const accountKeys = {
  pinned: (userId: string) => ["user-pinned", userId] as const,
  saved: (type: "post" | "reel") => ["saved", type] as const,
  collections: ["collections"] as const,
  collectionItems: (id: string) => ["collection-items", id] as const,
  blocks: ["blocks"] as const,
  closeFriends: ["close-friends"] as const,
  myReports: ["my-reports"] as const,
  help: (topic: string) => ["help", topic] as const,
  insights: (days: number) => ["insights", days] as const,
  notificationPrefs: ["notification-prefs"] as const,
  devices: ["devices"] as const,
  places: (q: string) => ["places-search", q] as const,
}

// ── Grid tiles ────────────────────────────────────────────────────

export type Tile =
  | { kind: "image"; src: string | null; multi: boolean }
  | { kind: "video"; src: string | null; multi: boolean }
  | { kind: "text"; text: string; background: string | null }
  | { kind: "poll"; text: string }
  | { kind: "audio"; text: string }

/** What a post looks like as a square grid tile. */
export function postTile(p: PostResponse): Tile {
  const first = p.media[0]
  const multi = p.media.length > 1
  if (p.type === "poll") return { kind: "poll", text: p.caption ?? "" }
  if (p.type === "audio") return { kind: "audio", text: p.caption ?? "" }
  if (first?.kind === "image") return { kind: "image", src: first.url, multi }
  if (first?.kind === "video") return { kind: "video", src: first.url, multi }
  return { kind: "text", text: p.caption ?? "", background: p.textBackground }
}

/** Pinned posts first (marked), then the rest without duplicates. */
export function mergePinned(pinned: PostResponse[], posts: PostResponse[]): PostResponse[] {
  const ids = new Set(pinned.map((p) => p.id))
  return [...pinned.map((p) => ({ ...p, isPinned: true })), ...posts.filter((p) => !ids.has(p.id))]
}

/** A saved-items page in either shape → posts or reels. */
export function savedPosts(page: CursorPage<PostResponse> | CursorPage<ReelResponse>): PostResponse[] {
  return page.items as PostResponse[]
}

/** Collection items → the post or reel each one wraps (skips deleted content). */
export type CollectionEntry =
  | { type: "post"; id: string; post: PostResponse; reel: null }
  | { type: "reel"; id: string; post: null; reel: ReelResponse }

export function collectionEntries(items: SavedItemResponse[]): CollectionEntry[] {
  return items.flatMap<CollectionEntry>((it) =>
    it.type === "post" && it.post
      ? [{ type: "post" as const, id: it.post.id, post: it.post, reel: null }]
      : it.type === "reel" && it.reel
        ? [{ type: "reel" as const, id: it.reel.id, post: null, reel: it.reel }]
        : [],
  )
}

// ── People ────────────────────────────────────────────────────────

export const firstName = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] ?? ""

/** "Followed by Dara, Malis and 8 others" */
export function mutualLine(p: Pick<ProfileResponse, "mutualFollowers" | "mutualFollowerCount">): Copy | null {
  const names = p.mutualFollowers.slice(0, 2).map((u) => firstName(u.displayName))
  if (names.length === 0) return null
  const others = Math.max(0, p.mutualFollowerCount - names.length)
  const list = names.join(", ")
  if (others === 0) return { en: `Followed by ${list}`, km: `តាមដានដោយ ${list}` }
  return {
    en: `Followed by ${list} and ${others} ${others === 1 ? "other" : "others"}`,
    km: `តាមដានដោយ ${list} និង ${others} នាក់ទៀត`,
  }
}

/** Local filter over a loaded people list (there is no server-side search for followers). */
export function filterPeople<T extends Pick<UserSummaryResponse, "displayName" | "username">>(people: T[], q: string) {
  const s = q.trim().toLowerCase()
  if (!s) return people
  return people.filter((p) => `${p.displayName} ${p.username}`.toLowerCase().includes(s))
}

/** Remove one person from a list (optimistic remove follower / unblock / decline). */
export const withoutUser = <T extends { id: string }>(list: T[], id: string) => list.filter((u) => u.id !== id)

/** Place name in the UI language. */
export const placeName = (p: PlaceResponse, locale: "en" | "km") => (locale === "km" && p.nameKm) || p.nameEn

/** Website link: adds https:// when missing; hides anything that isn't http(s). */
export function websiteHref(url: string | null | undefined): string | null {
  if (!url) return null
  const v = url.trim()
  if (!v) return null
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`
  try {
    const u = new URL(withScheme)
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null
  } catch {
    return null
  }
}

export const websiteLabel = (url: string) => url.replace(/^https?:\/\//i, "").replace(/\/$/, "")

// ── Collections ───────────────────────────────────────────────────

export function bumpCollection(list: CollectionResponse[], id: string, delta: number): CollectionResponse[] {
  return list.map((c) => (c.id === id ? { ...c, itemCount: Math.max(0, c.itemCount + delta) } : c))
}

export function renameCollection(list: CollectionResponse[], id: string, name: string): CollectionResponse[] {
  return list.map((c) => (c.id === id ? { ...c, name } : c))
}

export const COLLECTION_NAME_MAX = 50

export function validCollectionName(name: string) {
  const n = name.trim()
  return n.length > 0 && n.length <= COLLECTION_NAME_MAX
}
