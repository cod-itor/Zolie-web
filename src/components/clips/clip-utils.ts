/**
 * Pure helpers for Clips (no React): watch-time buffering for POST /reels/views,
 * list edits and optimistic reducers. Kept separate so they can be unit-tested.
 */
import type { LikeResponse, ReactionEmoji, ReelResponse, SaveResponse } from "@/types/api"

/** Backend rules for POST /reels/views */
export const VIEWS_MAX_PER_CALL = 50
export const VIEWS_MIN_WATCHED_MS = 1000

export type ReelView = { reelId: string; watchedMs: number }

/**
 * Accumulates watch time per clip between flushes. `drain()` hands out at most 50 views that
 * reached the backend's 1 s minimum; shorter ones stay until they add up (or are dropped on reset).
 */
export class WatchBuffer {
  private ms = new Map<string, number>()

  add(reelId: string, watchedMs: number) {
    if (!reelId || !Number.isFinite(watchedMs) || watchedMs <= 0) return
    this.ms.set(reelId, (this.ms.get(reelId) ?? 0) + watchedMs)
  }

  get(reelId: string) {
    return this.ms.get(reelId) ?? 0
  }

  get size() {
    return this.ms.size
  }

  drain(max = VIEWS_MAX_PER_CALL, minMs = VIEWS_MIN_WATCHED_MS): ReelView[] {
    const out: ReelView[] = []
    for (const [reelId, ms] of this.ms) {
      if (out.length >= max) break
      if (ms < minMs) continue
      out.push({ reelId, watchedMs: Math.round(ms) })
      this.ms.delete(reelId)
    }
    return out
  }

  /** Put views back after a failed (retryable) request. */
  restore(views: ReelView[]) {
    for (const v of views) this.add(v.reelId, v.watchedMs)
  }
}

/** Time watched from a `timeupdate` pair; ignores seeks, loops and long stalls. */
export function watchedDelta(prevSec: number | null, nextSec: number): number {
  if (prevSec === null) return 0
  const d = nextSec - prevSec
  return d > 0 && d < 1.5 ? d * 1000 : 0
}

/** Put `first` at the top of `items` once (deep-linked clip before the feed). */
export function withFirst<T extends { id: string }>(items: T[], first: T | null | undefined): T[] {
  if (!first) return items
  return [first, ...items.filter((x) => x.id !== first.id)]
}

export function patchById<T extends { id: string }>(items: T[], id: string, fn: (item: T) => T): T[] {
  let changed = false
  const next = items.map((x) => {
    if (x.id !== id) return x
    changed = true
    return fn(x)
  })
  return changed ? next : items
}

export const removeById = <T extends { id: string }>(items: T[], id: string) => items.filter((x) => x.id !== id)

/** Optimistic like / unlike. */
export function applyLike(r: ReelResponse, liked: boolean, reaction: ReactionEmoji | null): ReelResponse {
  if (r.likedByMe === liked && r.myReaction === reaction) return r
  const delta = liked === r.likedByMe ? 0 : liked ? 1 : -1
  return { ...r, likedByMe: liked, myReaction: liked ? reaction : null, likeCount: Math.max(0, r.likeCount + delta) }
}

/** Reconcile with the server's LikeResponse. */
export const reconcileLike = (r: ReelResponse, res: LikeResponse): ReelResponse => ({
  ...r,
  likedByMe: res.liked,
  myReaction: res.reaction,
  likeCount: res.likeCount,
})

export const reconcileSave = (r: ReelResponse, res: SaveResponse): ReelResponse => ({ ...r, savedByMe: res.saved })

/** Clip length for the badge, e.g. 0:34 / 1:30. */
export function clipLength(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** Absolute share link for a clip. */
export const clipUrl = (origin: string, id: string) => `${origin.replace(/\/$/, "")}/clips?id=${encodeURIComponent(id)}`

/** Next poll delay while a reel is processing (2 s, then slowly up to 6 s). */
export const processingPollMs = (attempt: number) => Math.min(6000, 2000 + attempt * 500)

/** Upload checks done before anything is sent: video only, ≤ 100 MB, ≤ 90 s. */
export const CLIP_MAX_BYTES = 100 * 1024 * 1024
export const CLIP_MAX_MS = 90_000

export type ClipFileProblem = "not_video" | "too_big" | "too_long" | null

export function clipFileProblem(file: { type: string; size: number }, durationMs?: number): ClipFileProblem {
  if (!file.type.startsWith("video/")) return "not_video"
  if (file.size > CLIP_MAX_BYTES) return "too_big"
  if (durationMs && durationMs > CLIP_MAX_MS) return "too_long"
  return null
}

// ── Clip editor (trim + cover) ──

/**
 * Server-side trim / cover is behind a flag until the backend ships it (NEXT_PUBLIC_REEL_TRIM=on).
 * Outside production builds, localStorage "zolie:reel-trim" = "on" previews the UI.
 */
export function reelTrimEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_REEL_TRIM === "on") return true
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return false
  try {
    return localStorage.getItem("zolie:reel-trim") === "on"
  } catch {
    return false
  }
}
export const TRIM_MIN_MS = 1000

export type ClipEdits = { trimStartMs: number; trimEndMs: number; coverTimeMs: number }

export const defaultEdits = (durationMs: number): ClipEdits => ({
  trimStartMs: 0,
  trimEndMs: Math.min(durationMs, CLIP_MAX_MS),
  coverTimeMs: 0,
})

/**
 * Move one trim handle. Keeps start < end by at least `minMs`, the kept range ≤ 90 s
 * (the other handle follows when needed), and the cover frame inside the range.
 */
export function moveTrim(
  edits: ClipEdits,
  handle: "start" | "end",
  ms: number,
  durationMs: number,
  minMs = TRIM_MIN_MS,
): ClipEdits {
  const t = Math.round(Math.min(durationMs, Math.max(0, ms)))
  let { trimStartMs: s, trimEndMs: e } = edits
  if (handle === "start") {
    s = Math.min(t, e - minMs)
    s = Math.max(0, s)
    if (e - s > CLIP_MAX_MS) e = s + CLIP_MAX_MS
  } else {
    e = Math.max(t, s + minMs)
    e = Math.min(durationMs, e)
    if (e - s > CLIP_MAX_MS) s = e - CLIP_MAX_MS
  }
  return { trimStartMs: s, trimEndMs: e, coverTimeMs: Math.min(e, Math.max(s, edits.coverTimeMs)) }
}

/** Cover time clamped into the kept range. */
export const setCover = (edits: ClipEdits, ms: number): ClipEdits => ({
  ...edits,
  coverTimeMs: Math.round(Math.min(edits.trimEndMs, Math.max(edits.trimStartMs, ms))),
})

/** Evenly spaced thumbnail times (middle of each slot). */
export function frameTimes(durationMs: number, count = 10): number[] {
  if (durationMs <= 0 || count <= 0) return []
  const slot = durationMs / count
  return Array.from({ length: count }, (_, i) => Math.round(slot * i + slot / 2))
}

/** Only the fields that differ from "whole clip, first frame" (so an untouched edit sends nothing). */
export function trimFields(edits: ClipEdits | null, durationMs: number | undefined) {
  if (!reelTrimEnabled() || !edits || !durationMs) return {}
  const out: { trimStartMs?: number; trimEndMs?: number; coverTimeMs?: number } = {}
  if (edits.trimStartMs > 0) out.trimStartMs = edits.trimStartMs
  if (edits.trimEndMs < durationMs) out.trimEndMs = edits.trimEndMs
  if (edits.coverTimeMs > 0) out.coverTimeMs = edits.coverTimeMs
  return out
}
