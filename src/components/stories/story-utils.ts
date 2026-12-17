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
  return { x: 0.5, y: [0.3, 0.6, 0.86][index % 3] }
}

export type StickerDraft = {
  type: StickerType
  prompt: string
  emoji: string
  /** ms from now until the countdown ends */
  endsInMs: number
  x: number
  y: number
  /** poll / quiz choices (2–4) */
  options: string[]
  /** quiz: index of the right choice */
  correctOption: number
  /** link sticker address */
  url: string
}

export const STICKER_OPTION_MAX = 40
const cleanOptions = (o: string[]) => o.map((x) => x.trim()).filter(Boolean)
export const isHttpUrl = (u: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u.trim())

export const DEFAULT_COUNTDOWN_MS = 6 * 3_600_000
const DAY_MS = 24 * 3_600_000

/** Validation that mirrors the backend, so problems show before posting. Returns a message key or null. */
export function stickerProblem(
  d: StickerDraft,
): "prompt" | "emoji" | "countdown" | "options" | "correct" | "url" | null {
  if ((d.type === "question" || d.type === "countdown" || d.type === "quiz") && !d.prompt.trim()) return "prompt"
  if (d.type === "poll" || d.type === "quiz") {
    const o = cleanOptions(d.options)
    if (o.length < 2 || o.length > 4 || o.some((x) => x.length > STICKER_OPTION_MAX)) return "options"
    if (
      d.type === "quiz" &&
      (d.correctOption < 0 || d.correctOption >= o.length || !d.options[d.correctOption]?.trim())
    )
      return "correct"
  }
  if (d.type === "link" && !isHttpUrl(d.url)) return "url"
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
    case "poll":
    case "quiz": {
      // Keep the chosen right answer pointing at the same text after empty choices are dropped
      const kept = d.options.map((x, i) => ({ x: x.trim(), i })).filter((o) => o.x)
      return {
        ...base,
        ...(d.prompt.trim() ? { prompt: d.prompt.trim().slice(0, STICKER_PROMPT_MAX) } : {}),
        options: kept.map((o) => o.x.slice(0, STICKER_OPTION_MAX)),
        ...(d.type === "quiz"
          ? {
              correctOption: Math.max(
                0,
                kept.findIndex((o) => o.i === d.correctOption),
              ),
            }
          : {}),
      }
    }
    case "link":
      return {
        ...base,
        url: d.url.trim(),
        ...(d.prompt.trim() ? { prompt: d.prompt.trim().slice(0, STICKER_PROMPT_MAX) } : {}),
      }
    case "mention":
      return base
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

// ── Live updates (`stories` events) ──

/** A new story arrived: bump that person's ring (unseen unless it's mine) or add a new ring. */
export function ringsAfterNewStory(
  rings: StoryRingResponse[],
  story: Pick<StoryResponse, "author" | "audience">,
  meId: string | null | undefined,
): StoryRingResponse[] {
  const mine = story.author.id === meId
  const cf = story.audience === "close_friends"
  if (rings.some((r) => r.user.id === story.author.id)) {
    return rings.map((r) =>
      r.user.id === story.author.id
        ? {
            ...r,
            storyCount: r.storyCount + 1,
            hasUnseen: mine ? r.hasUnseen : true,
            isCloseFriends: r.isCloseFriends || cf,
          }
        : r,
    )
  }
  return [...rings, { user: story.author, hasUnseen: !mine, isCloseFriends: cf, storyCount: 1 }]
}

/**
 * A story was removed. With the person's cached stories (after removal) the ring is exact;
 * without them the count just goes down by one. The ring disappears at zero.
 */
export function ringsAfterRemoved(
  rings: StoryRingResponse[],
  authorId: string,
  remaining?: Pick<StoryResponse, "seen" | "audience">[] | null,
): StoryRingResponse[] {
  return rings.flatMap((r) => {
    if (r.user.id !== authorId) return [r]
    const count = remaining ? remaining.length : r.storyCount - 1
    if (count <= 0) return []
    return [
      remaining
        ? {
            ...r,
            storyCount: count,
            hasUnseen: r.hasUnseen && remaining.some((s) => !s.seen),
            isCloseFriends: remaining.some((s) => s.audience === "close_friends"),
          }
        : { ...r, storyCount: count },
    ]
  })
}

// ── Story editor overlays (text + pen), baked into the photo on publish ──

export const STORY_FONTS = [
  { id: "modern", label: "Aa", family: "var(--font-jakarta)", weight: 800, style: "normal" },
  { id: "khmer", label: "អក", family: "var(--font-kantumruy)", weight: 700, style: "normal" },
  { id: "display", label: "អក្សរ", family: "var(--font-koulen)", weight: 400, style: "normal" },
  { id: "serif", label: "Aa", family: "Georgia, 'Times New Roman', serif", weight: 700, style: "italic" },
  { id: "mono", label: "Aa", family: "ui-monospace, SFMono-Regular, Menlo, monospace", weight: 700, style: "normal" },
] as const
export type StoryFontId = (typeof STORY_FONTS)[number]["id"]
export const storyFont = (id: StoryFontId) => STORY_FONTS.find((f) => f.id === id) ?? STORY_FONTS[0]

export const STORY_COLORS = ["#ffffff", "#0d0620", "#f5a524", "#f43f6e", "#7b2ff2", "#22c55e", "#3b82f6"] as const
export const PEN_SIZES = [0.008, 0.016, 0.03] as const

/** Positions are 0–1 of the 9:16 frame; `size` is the font size as a fraction of the frame width. */
export type TextOverlay = {
  id: string
  text: string
  font: StoryFontId
  color: string
  pill: boolean
  x: number
  y: number
  size: number
  rotation: number
}
/** Points are 0–1 of the frame; `size` is the line width as a fraction of the frame width. */
export type PenStroke = { color: string; size: number; points: [number, number][] }

export const TEXT_SIZE = { min: 0.04, max: 0.2, initial: 0.08 }

export const newTextOverlay = (id: string, index: number): TextOverlay => ({
  id,
  text: "",
  font: "modern",
  color: "#ffffff",
  pill: false,
  x: 0.5,
  y: [0.3, 0.45, 0.2, 0.55][index % 4],
  size: TEXT_SIZE.initial,
  rotation: 0,
})

/** Text colour on a pill: dark text on light pills and the other way round. */
export function pillColors(color: string): { bg: string; fg: string } {
  const hex = color.replace("#", "")
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const light = 0.299 * r + 0.587 * g + 0.114 * b > 160
  return { bg: color, fg: light ? "#0d0620" : "#ffffff" }
}

/** Two-finger gesture: scale by the distance ratio, rotate by the angle change (degrees). */
export function pinch(
  start: { dist: number; angle: number; size: number; rotation: number },
  now: { dist: number; angle: number },
): { size: number; rotation: number } {
  const ratio = start.dist > 0 ? now.dist / start.dist : 1
  const size = Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, start.size * ratio))
  let rotation = start.rotation + ((now.angle - start.angle) * 180) / Math.PI
  rotation = ((((rotation + 180) % 360) + 360) % 360) - 180
  return { size, rotation: Math.round(rotation) }
}

/** Output frame for baked stories: 9:16, ≤ 2048 px tall, never larger than needed. */
export function bakeSize(imgW: number, imgH: number): { w: number; h: number } {
  const h = Math.min(1920, Math.max(640, Math.round(Math.min(imgH, (imgW * 16) / 9))))
  return { w: Math.round((h * 9) / 16), h }
}
