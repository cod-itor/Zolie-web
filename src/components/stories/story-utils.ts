/**
 * Pure helpers for stories (no React): ring ordering, durations, seen state, backgrounds,
 * sticker placement and countdowns. Kept separate so they can be unit-tested.
 */
import type { StickerRequest, StickerType, StoryResponse, StoryRingResponse } from "@/types/api"

/** Photo / text / shared-post stories show for 6 s; videos for their length (3–60 s). */
export const STORY_IMAGE_MS = 6000
export const STORY_VIDEO_MAX_MS = 60_000

export function storyDurationMs(story: Pick<StoryResponse, "media">): number {
  const ms = story.media?.kind === "video" ? story.media.durationMs : null
  if (!ms) return STORY_IMAGE_MS
  return Math.min(STORY_VIDEO_MAX_MS, Math.max(3000, ms))
}

/** Start at the first story not seen yet (or the first one when all are seen / it's yours). */
export function firstUnseenIndex(stories: Pick<StoryResponse, "seen">[]): number {
  const i = stories.findIndex((s) => !s.seen)
  return i < 0 ? 0 : i
}

/** The ring before/after `userId` in the strip order, or null at the ends. */
export function adjacentRing(
  rings: StoryRingResponse[],
  userId: string | null | undefined,
  dir: 1 | -1,
): StoryRingResponse | null {
  if (!userId) return null
  const i = rings.findIndex((r) => r.user.id === userId)
  if (i < 0) return null
  return rings[i + dir] ?? null
}

export const markStorySeen = (stories: StoryResponse[], id: string): StoryResponse[] =>
  stories.map((s) => (s.id === id && !s.seen ? { ...s, seen: true } : s))

/** Ring state after a story was seen: hasUnseen flips once every story of that person is seen. */
export function ringsAfterSeen(
  rings: StoryRingResponse[],
  userId: string,
  stories: Pick<StoryResponse, "seen">[],
): StoryRingResponse[] {
  const hasUnseen = stories.some((s) => !s.seen)
  return rings.map((r) => (r.user.id === userId && r.hasUnseen !== hasUnseen ? { ...r, hasUnseen } : r))
}

/** Strip order: own ring first, then unseen, then seen — same as the backend, kept stable on local edits. */
export function sortRings(rings: StoryRingResponse[], meId: string | null | undefined): StoryRingResponse[] {
  const rank = (r: StoryRingResponse) => (r.user.id === meId ? 0 : r.hasUnseen ? 1 : 2)
  return rings
    .map((r, i) => ({ r, i }))
    .sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i)
    .map((x) => x.r)
}

/** Remove one story; drop the ring when it was the person's last one. */
export function ringsAfterDelete(rings: StoryRingResponse[], userId: string, remaining: number): StoryRingResponse[] {
  if (remaining <= 0) return rings.filter((r) => r.user.id !== userId)
  return rings.map((r) => (r.user.id === userId ? { ...r, storyCount: remaining } : r))
}

export type StoryRingStyle = "story" | "close-friends" | "seen"

export const ringStyle = (r: Pick<StoryRingResponse, "hasUnseen" | "isCloseFriends">): StoryRingStyle =>
  !r.hasUnseen ? "seen" : r.isCloseFriends ? "close-friends" : "story"

// ── Text story backgrounds (the API stores a free string ≤ 20 chars) ──
export const STORY_BACKGROUNDS = [
  { id: "sunrise", className: "bg-sunrise" },
  { id: "purple", className: "bg-[linear-gradient(160deg,#7b2ff2,#4c1d95)]" },
  { id: "lotus", className: "bg-[linear-gradient(160deg,#f43f6e,#7b2ff2)]" },
  { id: "mekong", className: "bg-[linear-gradient(160deg,#0ea5a4,#3b82f6_55%,#7b2ff2)]" },
  { id: "jungle", className: "bg-[linear-gradient(160deg,#16a34a,#0ea5a4)]" },
  { id: "night", className: "bg-[linear-gradient(160deg,#1e1b4b,#7b2ff2)]" },
] as const

export type StoryBackgroundId = (typeof STORY_BACKGROUNDS)[number]["id"]

/** Class or inline colour for a text story background; accepts the web keys (any case) and #hex. */
export function storyBackground(value: string | null | undefined): { className?: string; color?: string } {
  const v = (value ?? "").trim()
  if (/^#[0-9a-f]{3,8}$/i.test(v)) return { color: v }
  const hit = STORY_BACKGROUNDS.find((b) => b.id === v.toLowerCase())
  return { className: (hit ?? STORY_BACKGROUNDS[0]).className }
}

// ── Stickers ──
export const MAX_STICKERS = 3
export const STICKER_PROMPT_MAX = 100

export const clampUnit = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0.5))

/** Default spot for a new sticker so several don't stack on top of each other. */
export function defaultStickerPosition(index: number): { x: number; y: number } {
  return { x: 0.5, y: [0.62, 0.4, 0.8][index % 3] }
}

export type StickerDraft = {
  type: StickerType
  prompt: string
  emoji: string
  /** ms from now until the countdown ends */
  endsInMs: number
  x: number
  y: number
}

export const DEFAULT_COUNTDOWN_MS = 6 * 3_600_000
const DAY_MS = 24 * 3_600_000

/** Validation that mirrors the backend, so problems show before posting. Returns a message key or null. */
export function stickerProblem(d: StickerDraft): "prompt" | "emoji" | "countdown" | null {
  if ((d.type === "question" || d.type === "countdown") && !d.prompt.trim()) return "prompt"
  if (d.type === "emoji_slider" && !d.emoji.trim()) return "emoji"
  if (d.type === "countdown" && (d.endsInMs <= 60_000 || d.endsInMs > DAY_MS - 60_000)) return "countdown"
  return null
}

export function toStickerRequest(d: StickerDraft, nowMs: number): StickerRequest {
  const base = { type: d.type, x: clampUnit(d.x), y: clampUnit(d.y) }
  switch (d.type) {
    case "question":
      return { ...base, prompt: d.prompt.trim().slice(0, STICKER_PROMPT_MAX) }
    case "emoji_slider":
      return {
        ...base,
        emoji: d.emoji.trim(),
        ...(d.prompt.trim() ? { prompt: d.prompt.trim().slice(0, STICKER_PROMPT_MAX) } : {}),
      }
    case "countdown":
      return {
        ...base,
        prompt: d.prompt.trim().slice(0, STICKER_PROMPT_MAX),
        endsAt: new Date(nowMs + d.endsInMs).toISOString(),
      }
  }
}

/** Remaining time split for the countdown sticker; all zero once it has ended. */
export function countdownParts(endsAt: string | null, nowMs: number) {
  const left = Math.max(0, (endsAt ? Date.parse(endsAt) : nowMs) - nowMs)
  const totalMin = Math.floor(left / 60_000)
  return {
    ended: left <= 0,
    hours: Math.floor(totalMin / 60),
    minutes: totalMin % 60,
    seconds: Math.floor((left % 60_000) / 1000),
  }
}

/** One story per kind of content (backend rule): media, text or a shared post. */
export function storyKind(
  s: Pick<StoryResponse, "media" | "text" | "sharedPost">,
): "image" | "video" | "text" | "post" {
  if (s.sharedPost) return "post"
  if (s.media) return s.media.kind === "video" ? "video" : "image"
  return "text"
}
