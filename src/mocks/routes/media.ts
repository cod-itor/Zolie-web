/** Demo routes. Owner: Agent B — reels (Clips) and stories. Real paths (relative to /api/v1), real response shapes. */
import type {
  HighlightDetailResponse,
  CommentResponse,
  MessageResponse,
  ReactionEmoji,
  ReelResponse,
  StickerAnswerResponse,
  StoryResponse,
  StoryRingResponse,
} from "@/types/api"

import { demoMeNow } from "./core"
import {
  createDemoStories,
  demoFollowing,
  demoReels,
  demoSounds,
  demoStickerAnswers,
  demoStoryViewers,
} from "../data/media"
import { demoPlaces, users } from "../data/users"
import { ago, fail, paginate, route, type MockRoute } from "../router"

let reels: ReelResponse[] = structuredClone(demoReels)
let stories: StoryResponse[] = createDemoStories()
const reelComments = new Map<string, CommentResponse[]>()
const answers = new Map<string, StickerAnswerResponse[]>()
let highlights: HighlightDetailResponse[] = []
/** Demo uploads: reel id → time it becomes ready */
const processingUntil = new Map<string, number>()
let seq = 100

const me = () => {
  const m = demoMeNow()
  return { id: m.id, username: m.username, displayName: m.displayName, avatarUrl: m.avatarUrl }
}
const nextId = (ns: string) => `00000000-0000-4000-${ns}000-${String(++seq).padStart(12, "0")}`

/** A processing demo reel turns ready ~4 s after it was posted. */
function settle(r: ReelResponse): ReelResponse {
  const until = processingUntil.get(r.id)
  if (r.status === "processing" && until && Date.now() >= until) {
    processingUntil.delete(r.id)
    r.status = "ready"
  }
  return r
}

const findReel = (id: string) => {
  const r = reels.find((x) => x.id === id)
  if (!r) fail(404, "NOT_FOUND", "This Reel doesn’t exist.")
  return settle(r as ReelResponse)
}
const findStory = (id: string) => {
  const s = stories.find((x) => x.id === id)
  if (!s) fail(404, "NOT_FOUND", "This story doesn’t exist.")
  return s as StoryResponse
}

function seedComments(r: ReelResponse): CommentResponse[] {
  if (!reelComments.has(r.id)) {
    const people = [users.dara, users.malis, users.chanthy]
    const texts = ["Need this trip asap 😍", "Which road did you take from Kampot?", "The colours 🔥"]
    reelComments.set(
      r.id,
      people.slice(0, r.commentCount).map((u, i) => ({
        id: `${r.id}-c${i}`,
        author: u,
        text: texts[i],
        parentId: null,
        replyCount: 0,
        likeCount: 3 - i,
        likedByMe: false,
        isMine: false,
        isAuthor: false,
        createdAt: ago(30 + i * 20),
      })),
    )
  }
  return reelComments.get(r.id) as CommentResponse[]
}

function rings(): StoryRingResponse[] {
  const myId = me().id
  const byAuthor = new Map<string, StoryResponse[]>()
  for (const s of stories) byAuthor.set(s.author.id, [...(byAuthor.get(s.author.id) ?? []), s])
  return [...byAuthor.entries()]
    .map(([authorId, list]) => ({
      user: list[0].author,
      hasUnseen: authorId !== myId && list.some((s) => !s.seen),
      isCloseFriends: list.some((s) => s.audience === "close_friends"),
      storyCount: list.length,
    }))
    .sort(
      (a, b) => Number(b.user.id === myId) - Number(a.user.id === myId) || Number(b.hasUnseen) - Number(a.hasUnseen),
    )
}

const message = (text: string, storyId: string): MessageResponse => ({
  id: nextId("f"),
  conversationId: "demo-story-replies",
  senderId: me().id,
  sender: me(),
  clientMessageId: null,
  type: "story_reply",
  text,
  media: null,
  storyId,
  sharedPostId: null,
  sharedReelId: null,
  reactions: [],
  createdAt: new Date().toISOString(),
})

export const routes: MockRoute[] = [
  // ── Reels ──
  route("GET", "/reels/feed", ({ query }) => {
    const ready = reels.map(settle).filter((r) => r.status === "ready")
    const list = query.get("tab") === "following" ? ready.filter((r) => demoFollowing.has(r.author.id)) : ready
    return paginate(list, query, 10)
  }),
  route("GET", "/reels/:id", ({ params }) => findReel(params.id)),
  route("POST", "/reels", ({ body }) => {
    if (!body?.videoMediaId) fail(422, "VALIDATION_FAILED", "videoMediaId is required.")
    const r: ReelResponse = {
      id: nextId("b"),
      caption: body.caption ?? null,
      status: "processing",
      visibility: body.visibility ?? "public",
      author: me(),
      videoUrl: null,
      thumbnailUrl: null,
      durationMs: 15_000,
      place: demoPlaces.find((p) => p.id === body.placeId) ?? null,
      sound: demoSounds.find((s) => s.id === body.soundId) ?? demoSounds[0],
      likeCount: 0,
      commentCount: 0,
      shareCount: 0,
      viewCount: 0,
      likedByMe: false,
      myReaction: null,
      savedByMe: false,
      isMine: true,
      commentsEnabled: body.commentsEnabled !== false,
      createdAt: new Date().toISOString(),
    }
    processingUntil.set(r.id, Date.now() + 4000)
    reels = [r, ...reels]
    return r
  }),
  route("DELETE", "/reels/:id", ({ params }) => {
    const r = findReel(params.id)
    if (!r.isMine) fail(403, "FORBIDDEN", "You can’t delete this Reel.")
    reels = reels.filter((x) => x.id !== params.id)
  }),
  route("POST", "/reels/views", ({ body }) => {
    const views: { reelId: string; watchedMs: number }[] = body?.views ?? []
    if (views.length > 50) fail(422, "VALIDATION_FAILED", "At most 50 views per request.")
    for (const v of views) {
      const r = reels.find((x) => x.id === v.reelId)
      if (r && v.watchedMs >= 1000) r.viewCount += 1
    }
  }),
  route("GET", "/users/:id/reels", ({ params, query }) =>
    paginate(
      reels.map(settle).filter((r) => r.author.id === params.id && (r.status === "ready" || r.isMine)),
      query,
    ),
  ),
  route("PUT", "/reels/:id/like", ({ params, body }) => {
    const r = findReel(params.id)
    if (!r.likedByMe) r.likeCount += 1
    r.likedByMe = true
    r.myReaction = (body?.reaction as ReactionEmoji) ?? "💜"
    return { liked: true, reaction: r.myReaction, likeCount: r.likeCount }
  }),
  route("DELETE", "/reels/:id/like", ({ params }) => {
    const r = findReel(params.id)
    if (r.likedByMe) r.likeCount = Math.max(0, r.likeCount - 1)
    r.likedByMe = false
    r.myReaction = null
    return { liked: false, reaction: null, likeCount: r.likeCount }
  }),
  route("PUT", "/reels/:id/save", ({ params }) => ((findReel(params.id).savedByMe = true), { saved: true })),
  route("DELETE", "/reels/:id/save", ({ params }) => ((findReel(params.id).savedByMe = false), { saved: false })),
  route("POST", "/reels/:id/shares", ({ params }) => {
    const r = findReel(params.id)
    r.shareCount += 1
    return { shareCount: r.shareCount }
  }),
  route("GET", "/reels/:id/comments", ({ params, query }) => {
    const r = findReel(params.id)
    return paginate(
      seedComments(r).filter((c) => !c.parentId),
      query,
    )
  }),
  route("POST", "/reels/:id/comments", ({ params, body }) => {
    const r = findReel(params.id)
    if (!r.commentsEnabled) fail(403, "FORBIDDEN", "Comments are turned off.")
    if (!body?.text?.trim()) fail(422, "VALIDATION_FAILED", "text is required.")
    const c: CommentResponse = {
      id: nextId("9"),
      author: me(),
      text: body.text.trim(),
      parentId: body.parentId ?? null,
      replyCount: 0,
      likeCount: 0,
      likedByMe: false,
      isMine: true,
      isAuthor: r.isMine,
      createdAt: new Date().toISOString(),
    }
    reelComments.set(r.id, [c, ...seedComments(r)])
    if (!c.parentId) r.commentCount += 1
    return c
  }),

  // ── Stories ──
  route("GET", "/stories/feed", () => rings()),
  route("GET", "/users/:id/stories", ({ params }) => stories.filter((s) => s.author.id === params.id)),
  route("GET", "/stories/:id", ({ params }) => findStory(params.id)),
  route("POST", "/stories", ({ body }) => {
    const kinds = [body?.mediaId, body?.text?.trim(), body?.sharedPostId].filter(Boolean).length
    if (kinds !== 1) fail(422, "RULE_VIOLATION", "A moment needs exactly one of: mediaId, text or sharedPostId.")
    const types = (body.stickers ?? []).map((s: { type: string }) => s.type)
    if (new Set(types).size !== types.length)
      fail(422, "RULE_VIOLATION", "A story can have at most one sticker of each type.")
    const now = Date.now()
    const s: StoryResponse = {
      id: nextId("e"),
      author: me(),
      media: body.mediaId
        ? {
            id: body.mediaId,
            kind: "image",
            url: "/images/photos/kampot-sunset.webp",
            width: 1080,
            height: 1920,
            durationMs: null,
          }
        : null,
      text: body.text?.trim() ?? null,
      textBackground: body.textBackground ?? null,
      sharedPost: null,
      sharedReel: null,
      myReaction: null,
      audience: body.audience ?? "everyone",
      seen: true,
      isMine: true,
      viewCount: 0,
      stickers: (body.stickers ?? []).map((st: Record<string, unknown>) => ({
        id: nextId("d"),
        type: st.type,
        prompt: st.prompt ?? null,
        emoji: st.emoji ?? null,
        endsAt: st.endsAt ?? null,
        x: st.x ?? 0.5,
        y: st.y ?? 0.5,
        scale: st.scale ?? 1,
        rotation: st.rotation ?? 0,
        answered: false,
        reminderSet: false,
        responseCount: 0,
        options: Array.isArray(st.options)
          ? (st.options as string[]).map((text, index) => ({ index, text, voteCount: 0, percent: 0 }))
          : null,
        myOption: null,
        correctOption: typeof st.correctOption === "number" ? st.correctOption : null,
        isCorrect: null,
        url: (st.url as string) ?? null,
        mentionedUser: null,
      })),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 24 * 3_600_000).toISOString(),
    }
    stories = [...stories, s]
    return s
  }),
  // V10: reactions, poll / quiz votes, archive, highlights
  route("POST", "/stories/:id/reactions", ({ params, body }) => {
    const s = findStory(params.id)
    if (s.isMine) fail(422, "RULE_VIOLATION", "You cannot react to your own story.")
    s.myReaction = body?.reaction ?? "💜"
    return message(s.myReaction as string, s.id)
  }),
  route("DELETE", "/stories/:id/reactions", ({ params }) => void (findStory(params.id).myReaction = null)),
  route("POST", "/stories/:id/stickers/:stickerId/votes", ({ params, body }) => {
    const st = findStory(params.id).stickers.find((x) => x.id === params.stickerId)
    if (!st || !st.options) return fail(422, "RULE_VIOLATION", "Only poll and quiz stickers take votes.")
    if (st.myOption != null) fail(409, "ALREADY_ANSWERED", "You already voted.")
    const option = Number(body?.option)
    if (!st.options.some((o) => o.index === option)) fail(422, "RULE_VIOLATION", "option must be one of the choices.")
    st.options = st.options.map((o) => ({ ...o, voteCount: (o.voteCount ?? 0) + (o.index === option ? 1 : 0) }))
    const total = st.options.reduce((n, o) => n + (o.voteCount ?? 0), 0)
    st.options = st.options.map((o) => ({ ...o, percent: Math.round(((o.voteCount ?? 0) * 100) / total) }))
    st.myOption = option
    st.answered = true
    if (st.type === "quiz") st.isCorrect = st.correctOption === option
    return st
  }),
  route("GET", "/me/stories/archive", ({ query }) =>
    paginate(
      stories.filter((s) => s.isMine),
      query,
      30,
    ),
  ),
  route("GET", "/users/:id/highlights", ({ params }) =>
    highlights
      .filter((h) => h.owner.id === params.id)
      .map(({ owner, stories: list, ...h }) => {
        void owner
        return { ...h, storyCount: list.length }
      }),
  ),
  route("GET", "/highlights/:id", ({ params }) => {
    const h = highlights.find((x) => x.id === params.id)
    if (!h) return fail(404, "NOT_FOUND", "This highlight doesn’t exist.")
    return h
  }),
  route("POST", "/me/highlights", ({ body }) => {
    const picked = stories.filter((s) => (body?.storyIds ?? []).includes(s.id))
    const now = new Date().toISOString()
    const h: HighlightDetailResponse = {
      id: nextId("7"),
      title: String(body?.title ?? "Highlight").slice(0, 40),
      owner: me(),
      cover: picked[0]?.media ?? null,
      stories: picked,
      createdAt: now,
      updatedAt: now,
    }
    highlights = [...highlights, h]
    return { id: h.id, title: h.title, cover: h.cover, storyCount: picked.length, createdAt: now, updatedAt: now }
  }),
  route(
    "DELETE",
    "/me/highlights/:id",
    ({ params }) => void (highlights = highlights.filter((h) => h.id !== params.id)),
  ),
  route("PUT", "/me/highlights/:id/stories/:storyId", ({ params }) => {
    const h = highlights.find((x) => x.id === params.id)
    const s = stories.find((x) => x.id === params.storyId)
    if (h && s && !h.stories.some((x) => x.id === s.id)) h.stories = [...h.stories, s]
  }),
  route("DELETE", "/me/highlights/:id/stories/:storyId", ({ params }) => {
    const h = highlights.find((x) => x.id === params.id)
    if (h) h.stories = h.stories.filter((x) => x.id !== params.storyId)
  }),
  route("DELETE", "/stories/:id", ({ params }) => {
    if (!findStory(params.id).isMine) fail(403, "FORBIDDEN", "You can’t delete this story.")
    stories = stories.filter((s) => s.id !== params.id)
  }),
  route("POST", "/stories/:id/views", ({ params }) => {
    const s = findStory(params.id)
    s.seen = true
  }),
  route("GET", "/stories/:id/viewers", ({ params, query }) => {
    if (!findStory(params.id).isMine) fail(403, "FORBIDDEN", "Only the author can see viewers.")
    return paginate(demoStoryViewers, query, 30)
  }),
  route("POST", "/stories/:id/replies", ({ params, body }) => {
    const s = findStory(params.id)
    if (s.isMine) fail(422, "RULE_VIOLATION", "You cannot reply to your own story.")
    if (!body?.text?.trim()) fail(422, "VALIDATION_FAILED", "text is required.")
    return message(body.text.trim(), s.id)
  }),
  route("POST", "/stories/:id/stickers/:stickerId/responses", ({ params, body }) => {
    const s = findStory(params.id)
    const st = s.stickers.find((x) => x.id === params.stickerId)
    if (!st) fail(404, "NOT_FOUND", "This sticker doesn’t exist.")
    if (st!.type === "countdown")
      fail(422, "RULE_VIOLATION", "A countdown sticker has no answer. Use the reminder instead.")
    if (st!.answered) fail(409, "ALREADY_ANSWERED", "You already answered this sticker.")
    st!.answered = true
    return message(st!.type === "emoji_slider" ? `${st!.emoji} ${body?.value}%` : String(body?.text ?? ""), s.id)
  }),
  route("GET", "/stories/:id/stickers/:stickerId/responses", ({ params, query }) => {
    const s = findStory(params.id)
    if (!s.isMine) fail(403, "FORBIDDEN", "Only the author can see answers.")
    const st = s.stickers.find((x) => x.id === params.stickerId)
    if (!st) fail(404, "NOT_FOUND", "This sticker doesn’t exist.")
    const all = answers.get(st!.id) ?? (st!.type === "question" ? demoStickerAnswers : [])
    const page = paginate(all, query, 30)
    const values = all.map((a) => a.value).filter((v): v is number => v != null)
    return {
      ...page,
      responseCount: all.length,
      sliderAverage: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null,
    }
  }),
  route("PUT", "/stories/:id/stickers/:stickerId/reminder", ({ params }) => {
    const st = findStory(params.id).stickers.find((x) => x.id === params.stickerId)
    if (!st || st.type !== "countdown") fail(422, "RULE_VIOLATION", "Only countdown stickers have reminders.")
    st!.reminderSet = true
  }),
  route("DELETE", "/stories/:id/stickers/:stickerId/reminder", ({ params }) => {
    const st = findStory(params.id).stickers.find((x) => x.id === params.stickerId)
    if (st) st.reminderSet = false
  }),
]

/** Test hook: reset demo state between tests. */
export function resetMediaDemo() {
  reels = structuredClone(demoReels)
  stories = createDemoStories()
  reelComments.clear()
  answers.clear()
  highlights = []
  processingUntil.clear()
}
