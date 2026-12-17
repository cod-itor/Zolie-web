/**
 * Pure rules for the create form, mirroring ZolieAPI's PostService validation so the person sees
 * the problem before anything is sent.
 */
import type { CreatePostRequest, MediaKind, PostType, Visibility } from "@/types/api"

import type { Copy } from "./post-utils"

export const MAX_CAPTION = 2200
export const MAX_POLL_OPTION = 80
export const MIN_POLL_OPTIONS = 2
export const MAX_POLL_OPTIONS = 4
export const MAX_CAROUSEL = 10

/** Which uploaded kinds a post type takes, and how many. */
export const MEDIA_RULES: Record<PostType, { kinds: MediaKind[]; min: number; max: number }> = {
  text: { kinds: [], min: 0, max: 0 },
  poll: { kinds: [], min: 0, max: 0 },
  photo: { kinds: ["image"], min: 1, max: 1 },
  video: { kinds: ["video"], min: 1, max: 1 },
  audio: { kinds: ["audio"], min: 1, max: 1 },
  // "Photos" in the UI: 1–10 photos/videos (posted as photo, video or carousel)
  carousel: { kinds: ["image", "video"], min: 1, max: MAX_CAROUSEL },
}

export const acceptFor = (type: PostType) =>
  MEDIA_RULES[type].kinds.map((k) => (k === "image" ? "image/*" : k === "video" ? "video/*" : "audio/*")).join(",")

export const POLL_DURATIONS = [
  { id: "1d", hours: 24, label: { en: "1 day", km: "១ ថ្ងៃ" } },
  { id: "3d", hours: 72, label: { en: "3 days", km: "៣ ថ្ងៃ" } },
  { id: "7d", hours: 168, label: { en: "1 week", km: "១ សប្តាហ៍" } },
  { id: "none", hours: 0, label: { en: "No end", km: "គ្មានកំណត់" } },
] as const

export type PollDuration = (typeof POLL_DURATIONS)[number]["id"]

export interface Draft {
  type: PostType
  caption: string
  visibility: Visibility
  commentsEnabled: boolean
  /** Ready media, in order */
  media: { mediaId: string; kind: MediaKind }[]
  /** Media still uploading or failed */
  pendingUploads: number
  pollOptions: string[]
  pollDuration: PollDuration
  pollAllowMultiple: boolean
  pollShowResults: boolean
  textBackground: string
  textStyle: string
  placeId: string | null
  soundId: string | null
  taggedUserIds: string[]
  /** mediaId → alt text (only this post's media) */
  altTexts?: Record<string, string>
}

/** The first problem with the draft, or null when it can be posted. */
export function draftProblem(d: Draft): Copy | null {
  const caption = d.caption.trim()
  if (caption.length > MAX_CAPTION) return { en: "The text is too long.", km: "អត្ថបទវែងពេក។" }
  if (d.pendingUploads > 0) return { en: "Wait for the upload to finish.", km: "សូមរង់ចាំការផ្ទុកឡើងបញ្ចប់។" }
  if (d.type === "text" && !caption) return { en: "Write something first.", km: "សូមសរសេរអ្វីមួយជាមុនសិន។" }
  if (d.type === "poll") {
    if (!caption) return { en: "Ask a question.", km: "សូមសួរសំណួរ។" }
    const opts = d.pollOptions.map((o) => o.trim()).filter(Boolean)
    if (opts.length < MIN_POLL_OPTIONS) return { en: "Add at least 2 options.", km: "បន្ថែមជម្រើសយ៉ាងហោចណាស់ ២។" }
    if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length)
      return { en: "Options must be different.", km: "ជម្រើសត្រូវតែខុសគ្នា។" }
    if (opts.some((o) => o.length > MAX_POLL_OPTION))
      return { en: "Options can be up to 80 characters.", km: "ជម្រើសអាចមានរហូតដល់ ៨០ តួអក្សរ។" }
  }
  const rule = MEDIA_RULES[d.type]
  if (rule.max > 0) {
    if (d.media.some((m) => !rule.kinds.includes(m.kind)))
      return { en: "This file type doesn’t fit this post.", km: "ប្រភេទឯកសារនេះមិនត្រូវនឹងការបង្ហោះនេះទេ។" }
    if (d.media.length < rule.min)
      return d.type === "carousel"
        ? { en: "Add a photo or video.", km: "បន្ថែមរូបថត ឬវីដេអូ។" }
        : d.type === "audio"
          ? { en: "Add an audio file.", km: "បន្ថែមឯកសារសំឡេង។" }
          : d.type === "video"
            ? { en: "Add a video.", km: "បន្ថែមវីដេអូ។" }
            : { en: "Add a photo.", km: "បន្ថែមរូបថត។" }
    if (d.media.length > rule.max) return { en: `Up to ${rule.max} items.`, km: `រហូតដល់ ${rule.max}។` }
  }
  return null
}

/** "Photos" posts as photo (1 image), video (1 video) or carousel (2–10). */
export function postTypeFor(d: Pick<Draft, "type" | "media">): Draft["type"] {
  if (d.type !== "carousel" || d.media.length !== 1) return d.type
  return d.media[0].kind === "video" ? "video" : "photo"
}

/** Body for POST /posts. `now` is injected for tests. */
export function buildCreateRequest(d: Draft, now = Date.now()): CreatePostRequest {
  const caption = d.caption.trim()
  const body: CreatePostRequest = {
    type: postTypeFor(d),
    visibility: d.visibility,
    commentsEnabled: d.commentsEnabled,
  }
  if (caption) body.caption = caption
  if (MEDIA_RULES[d.type].max > 0) body.mediaIds = d.media.map((m) => m.mediaId)
  if (d.type === "poll") {
    const hours = POLL_DURATIONS.find((p) => p.id === d.pollDuration)?.hours ?? 0
    body.poll = {
      options: d.pollOptions.map((o) => o.trim()).filter(Boolean),
      allowMultiple: d.pollAllowMultiple,
      showResultsBeforeVoting: d.pollShowResults,
      ...(hours ? { endsAt: new Date(now + hours * 3_600_000).toISOString() } : {}),
    }
  }
  // Background only when picked and the text is short enough to be a poster
  if (d.type === "text" && d.textBackground !== "none" && caption.length <= 150) {
    body.textBackground = d.textBackground
    body.textStyle = d.textStyle
  }
  if (d.placeId) body.placeId = d.placeId
  if (d.soundId) body.soundId = d.soundId
  if (d.taggedUserIds.length) body.taggedUserIds = d.taggedUserIds
  if (d.altTexts) {
    const mine = new Set(d.media.map((m) => m.mediaId))
    const alt = Object.fromEntries(
      Object.entries(d.altTexts)
        .map(([id, text]) => [id, text.trim().slice(0, 300)] as const)
        .filter(([id, text]) => mine.has(id) && text.length > 0),
    )
    if (Object.keys(alt).length) body.altTexts = alt
  }
  return body
}

/** Keeps the uploads that still fit when switching post type (e.g. carousel → photo keeps the first image). */
export function keepForType<T extends { kind: MediaKind }>(items: T[], type: PostType): { keep: T[]; drop: T[] } {
  const rule = MEDIA_RULES[type]
  const keep: T[] = []
  const drop: T[] = []
  for (const it of items) {
    if (rule.kinds.includes(it.kind) && keep.length < rule.max) keep.push(it)
    else drop.push(it)
  }
  return { keep, drop }
}
