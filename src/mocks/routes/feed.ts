/**
 * Demo routes. Owner: Agent A — feed, posts, comments, search, hashtags, places, sounds.
 * Real paths (relative to /api/v1), real response shapes, the same rules the backend enforces.
 */
import type {
  CommentResponse,
  CreatePostRequest,
  LikeResponse,
  PollResponse,
  PostResponse,
  ReactionEmoji,
  ReelResponse,
  SoundResponse,
  UpdatePostRequest,
} from "@/types/api"

import { createDemoComments, createDemoPosts, demoHashtags, img, optionId } from "../data/feed"
import { demoReels, demoSounds } from "../data/media"
import { allUsers, demoPlaces, users } from "../data/users"
import { fail, paginate, route, type MockRoute } from "../router"

// ── State (per page load) ────────────────────────────────────────
let posts: PostResponse[] = createDemoPosts()
let comments: Record<string, CommentResponse[]> = createDemoComments()
const hidden = new Set<string>()
const followedTags = new Set<string>(["ppeats"])
const savedPlaces = new Set<string>()
const likedComments = new Set<string>()
const sounds: SoundResponse[] = [...demoSounds]
let seq = 1000
const newId = (ns: string) => `00000000-0000-4000-${ns}-${String(++seq).padStart(12, "0")}`

for (const p of posts) p.commentCount = comments[p.id]?.length ?? p.commentCount

/** Reset the demo state (tests). */
export function resetFeedDemo() {
  posts = createDemoPosts()
  comments = createDemoComments()
  hidden.clear()
  likedComments.clear()
  for (const p of posts) p.commentCount = comments[p.id]?.length ?? p.commentCount
}

const me = () => users.me
const findPost = (id: string) => posts.find((p) => p.id === id) ?? fail(404, "NOT_FOUND", "Post not found.")
const visible = (p: PostResponse) => !hidden.has(p.id)
const byNewest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt)
const allComments = () => Object.values(comments).flat()
const findComment = (id: string) =>
  allComments().find((c) => c.id === id) ?? fail(404, "NOT_FOUND", "Comment not found.")
const postOfComment = (id: string) => Object.keys(comments).find((pid) => comments[pid].some((c) => c.id === id))
const tagsOf = (text: string | null) =>
  (text?.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).map((t) => t.slice(1).toLowerCase())
const like = (q: string) => q.trim().toLowerCase()

function setReaction(p: PostResponse, reaction: ReactionEmoji | null): LikeResponse {
  const had = p.likedByMe
  p.likedByMe = reaction !== null
  p.myReaction = reaction
  p.likeCount = Math.max(0, p.likeCount + (reaction && !had ? 1 : !reaction && had ? -1 : 0))
  if (reaction && !p.topReactions.includes(reaction)) p.topReactions = [reaction, ...p.topReactions].slice(0, 3)
  return { liked: p.likedByMe, reaction: p.myReaction, likeCount: p.likeCount }
}

function withPercents(poll: PollResponse): PollResponse {
  const total = poll.totalVotes
  return {
    ...poll,
    options: poll.options.map((o) => ({ ...o, percent: total ? Math.round((o.voteCount / total) * 100) : 0 })),
  }
}

/** What a viewer sees: hidden results while they haven't voted (unless the poll ended). */
function pollView(poll: PollResponse): PollResponse {
  const hideNow = poll.resultsHidden && poll.votedOptionIds.length === 0 && !poll.ended
  return hideNow ? { ...poll, options: poll.options.map((o) => ({ ...o, voteCount: 0, percent: 0 })) } : poll
}
const view = (p: PostResponse): PostResponse => (p.poll ? { ...p, poll: pollView(p.poll) } : p)

export const routes: MockRoute[] = [
  // ── Feed ───────────────────────────────────────────────────────
  route("GET", "/feed/home", ({ query }) => paginate(posts.filter(visible).sort(byNewest).map(view), query)),
  route("GET", "/feed/public", ({ query }) =>
    paginate(
      posts
        .filter((p) => p.visibility === "public")
        .sort(byNewest)
        .map((p) => view({ ...p, likedByMe: false, myReaction: null, savedByMe: false, isMine: false })),
      query,
    ),
  ),

  // ── Posts ──────────────────────────────────────────────────────
  route("POST", "/posts", ({ body }: { body: CreatePostRequest }) => {
    const caption = body.caption?.trim() || null
    if ((body.type === "text" || body.type === "poll") && !caption)
      fail(422, "RULE_VIOLATION", "caption is required for this post type.")
    const n = body.mediaIds?.length ?? 0
    if (body.type === "carousel" && (n < 2 || n > 10))
      fail(422, "RULE_VIOLATION", "A carousel needs 2 to 10 photos or videos.")
    if ((body.type === "photo" || body.type === "video" || body.type === "audio") && n !== 1)
      fail(422, "RULE_VIOLATION", "This post needs exactly one file.")
    if (body.type === "poll" && (!body.poll || body.poll.options.length < 2 || body.poll.options.length > 4))
      fail(422, "RULE_VIOLATION", "A poll needs 2 to 4 different options.")
    const now = new Date().toISOString()
    const demoPhotos = ["royal-palace", "waterfall-1", "skater", "floating-village", "sunset-water"]
    const post: PostResponse = {
      id: newId("a100"),
      type: body.type,
      caption,
      visibility: body.visibility ?? "public",
      author: me(),
      // Demo uploads have no server copy; show demo photos in their place
      media: (body.mediaIds ?? []).map((mediaId, i) =>
        body.type === "audio"
          ? { id: newId("a300"), kind: "audio", url: null, width: null, height: null, durationMs: 30_000 }
          : { ...img(demoPhotos[i % demoPhotos.length]), altText: body.altTexts?.[mediaId] ?? null },
      ),
      poll:
        body.type === "poll" && body.poll
          ? {
              options: body.poll.options.map((text, i) => ({
                id: optionId(100 + seq * 10 + i),
                text,
                voteCount: 0,
                percent: 0,
              })),
              totalVotes: 0,
              endsAt: body.poll.endsAt ?? null,
              ended: false,
              allowMultiple: !!body.poll.allowMultiple,
              resultsHidden: body.poll.showResultsBeforeVoting === false,
              votedOptionIds: [],
            }
          : null,
      place: demoPlaces.find((p) => p.id === body.placeId) ?? null,
      sound: sounds.find((s) => s.id === body.soundId) ?? null,
      textBackground: body.textBackground ?? null,
      textStyle: body.textStyle ?? null,
      likeCount: 0,
      commentCount: 0,
      shareCount: 0,
      reachCount: 0,
      likedByMe: false,
      myReaction: null,
      topReactions: [],
      savedByMe: false,
      isMine: true,
      isPinned: false,
      commentsEnabled: body.commentsEnabled !== false,
      hideLikeCount: false,
      createdAt: now,
      updatedAt: now,
    }
    posts = [post, ...posts]
    return post
  }),
  route("GET", "/posts/:id", ({ params }) => view(findPost(params.id))),
  route("PATCH", "/posts/:id", ({ params, body }: { params: Record<string, string>; body: UpdatePostRequest }) => {
    const p = findPost(params.id)
    if (!p.isMine) fail(403, "FORBIDDEN", "You can’t edit this post.")
    const { pinned, taggedUserIds, placeId, ...rest } = body
    void taggedUserIds
    if (pinned !== undefined) {
      if (pinned && !p.isPinned && posts.filter((x) => x.isMine && x.isPinned).length >= 3)
        fail(422, "RULE_VIOLATION", "You can pin up to 3 posts.")
      p.isPinned = pinned
    }
    if (placeId !== undefined) p.place = demoPlaces.find((x) => x.id === placeId) ?? null
    Object.assign(p, rest, { updatedAt: new Date().toISOString() })
    return view(p)
  }),
  route("DELETE", "/posts/:id", ({ params }) => {
    const p = findPost(params.id)
    if (!p.isMine) fail(403, "FORBIDDEN", "You can’t delete this post.")
    posts = posts.filter((x) => x.id !== p.id)
  }),
  route("PUT", "/posts/:id/like", ({ params, body }) => setReaction(findPost(params.id), body?.reaction ?? "💜")),
  route("DELETE", "/posts/:id/like", ({ params }) => setReaction(findPost(params.id), null)),
  route("GET", "/posts/:id/likes", ({ params, query }) => {
    const p = findPost(params.id)
    const people = allUsers.filter((u) => u.id !== me().id)
    const list = [...(p.likedByMe ? [me()] : []), ...people].slice(0, Math.min(p.likeCount, 40))
    return paginate(list, query)
  }),
  route("PUT", "/posts/:id/save", ({ params }) => ((findPost(params.id).savedByMe = true), { saved: true })),
  route("DELETE", "/posts/:id/save", ({ params }) => ((findPost(params.id).savedByMe = false), { saved: false })),
  route("PUT", "/posts/:id/hide", ({ params }) => void hidden.add(findPost(params.id).id)),
  route("DELETE", "/posts/:id/hide", ({ params }) => void hidden.delete(params.id)),
  route("POST", "/posts/:id/shares", ({ params }) => {
    const p = findPost(params.id)
    p.shareCount += 1
    return { shareCount: p.shareCount }
  }),
  route("POST", "/posts/views", ({ body }) => {
    if (!Array.isArray(body?.postIds) || body.postIds.length === 0 || body.postIds.length > 200)
      fail(400, "VALIDATION_FAILED", "postIds must have 1 to 200 ids.")
    for (const id of body.postIds as string[]) {
      const p = posts.find((x) => x.id === id)
      if (p?.reachCount !== null && p?.reachCount !== undefined) p.reachCount += 1
    }
  }),
  route("POST", "/posts/:id/poll/votes", ({ params, body }) => {
    const p = findPost(params.id)
    if (!p.poll) fail(422, "RULE_VIOLATION", "This post is not a poll.")
    const poll = p.poll!
    if (poll.ended || (poll.endsAt && Date.parse(poll.endsAt) <= Date.now()))
      fail(409, "POLL_ENDED", "This poll has ended.")
    if (!poll.options.some((o) => o.id === body?.optionId))
      fail(422, "RULE_VIOLATION", "This option does not belong to the poll.")
    if ((!poll.allowMultiple && poll.votedOptionIds.length > 0) || poll.votedOptionIds.includes(body.optionId))
      fail(409, "ALREADY_VOTED", "You already voted.")
    const first = poll.votedOptionIds.length === 0
    p.poll = withPercents({
      ...poll,
      totalVotes: poll.totalVotes + (first ? 1 : 0),
      votedOptionIds: [...poll.votedOptionIds, body.optionId],
      options: poll.options.map((o) => (o.id === body.optionId ? { ...o, voteCount: o.voteCount + 1 } : o)),
    })
    return p.poll
  }),

  // ── Comments ───────────────────────────────────────────────────
  route("GET", "/posts/:id/comments", ({ params, query }) => {
    findPost(params.id)
    return paginate(
      (comments[params.id] ?? [])
        .filter((c) => !c.parentId)
        .sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned) || byNewest(a, b)),
      query,
    )
  }),
  route("POST", "/posts/:id/comments", ({ params, body }) => {
    const p = findPost(params.id)
    if (!p.commentsEnabled) fail(422, "RULE_VIOLATION", "Comments are turned off.")
    const text = String(body?.text ?? "").trim()
    if (!text) fail(400, "VALIDATION_FAILED", "text is required.")
    if (text.length > 1000) fail(400, "VALIDATION_FAILED", "text can be up to 1000 characters.")
    let parentId: string | null = null
    if (body.parentId) {
      const parent = (comments[p.id] ?? []).find((x) => x.id === body.parentId)
      if (!parent) fail(422, "RULE_VIOLATION", "The parent comment belongs to different content.")
      parentId = parent!.parentId ?? parent!.id
      const root = (comments[p.id] ?? []).find((x) => x.id === parentId)
      if (root) root.replyCount += 1
    }
    const comment: CommentResponse = {
      id: newId("a200"),
      author: me(),
      text,
      parentId,
      replyCount: 0,
      likeCount: 0,
      likedByMe: false,
      isMine: true,
      isAuthor: p.isMine,
      createdAt: new Date().toISOString(),
    }
    comments[p.id] = [...(comments[p.id] ?? []), comment]
    p.commentCount += 1
    return comment
  }),
  route("GET", "/comments/:id/replies", ({ params, query }) => {
    findComment(params.id)
    const replies = allComments()
      .filter((c) => c.parentId === params.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return paginate(replies, query)
  }),
  route("PUT", "/comments/:id/like", ({ params }) => {
    const c = findComment(params.id)
    if (!c.likedByMe) c.likeCount += 1
    c.likedByMe = true
    likedComments.add(c.id)
    return { liked: true, reaction: null, likeCount: c.likeCount }
  }),
  route("DELETE", "/comments/:id/like", ({ params }) => {
    const c = findComment(params.id)
    if (c.likedByMe) c.likeCount = Math.max(0, c.likeCount - 1)
    c.likedByMe = false
    likedComments.delete(c.id)
    return { liked: false, reaction: null, likeCount: c.likeCount }
  }),
  route("PATCH", "/comments/:id", ({ params, body }) => {
    const c = findComment(params.id)
    if (!c.isMine) fail(403, "FORBIDDEN", "You can only edit your own comments.")
    const text = String(body?.text ?? "").trim()
    if (!text) fail(400, "VALIDATION_FAILED", "text is required.")
    Object.assign(c, { text, edited: true, editedAt: new Date().toISOString() })
    return c
  }),
  route("PUT", "/posts/:id/pinned-comment", ({ params, body }) => {
    const p = findPost(params.id)
    if (!p.isMine) fail(403, "FORBIDDEN", "Only the author can pin comments.")
    for (const c of comments[p.id] ?? []) c.isPinned = c.id === body?.commentId
    return findComment(body?.commentId)
  }),
  route("DELETE", "/posts/:id/pinned-comment", ({ params }) => {
    for (const c of comments[findPost(params.id).id] ?? []) c.isPinned = false
  }),
  route("GET", "/posts/:id/comments/hidden", () => ({ items: [], nextCursor: null })),
  route("POST", "/comments/:id/approve", ({ params }) => ({ ...findComment(params.id), reviewStatus: null })),
  route("DELETE", "/comments/:id", ({ params }) => {
    const c = findComment(params.id)
    const pid = postOfComment(c.id)
    const p = pid ? posts.find((x) => x.id === pid) : undefined
    if (!c.isMine && !p?.isMine) fail(403, "FORBIDDEN", "You can’t delete this comment.")
    if (!pid) return
    const removed = comments[pid].filter((x) => x.id === c.id || x.parentId === c.id)
    comments[pid] = comments[pid].filter((x) => !removed.includes(x))
    if (c.parentId) {
      const root = comments[pid].find((x) => x.id === c.parentId)
      if (root) root.replyCount = Math.max(0, root.replyCount - 1)
    }
    if (p) p.commentCount = Math.max(0, p.commentCount - removed.length)
  }),

  // ── Search & discovery ─────────────────────────────────────────
  route("GET", "/search", ({ query }) => {
    const q = like(query.get("q") ?? "")
    if (!q) fail(400, "VALIDATION_FAILED", "q is required.")
    const bare = q.replace(/^[#@]/, "")
    switch (query.get("type") ?? "users") {
      case "users":
        return paginate(
          allUsers.filter((u) => u.username.toLowerCase().includes(bare) || u.displayName.toLowerCase().includes(bare)),
          query,
        )
      case "posts":
        return paginate(
          posts
            .filter((p) => p.visibility === "public" && p.caption?.toLowerCase().includes(q))
            .sort(byNewest)
            .map(view),
          query,
        )
      case "reels":
        return paginate(
          demoReels.filter((r) => r.caption?.toLowerCase().includes(q) || r.author.username.includes(bare)),
          query,
        )
      case "hashtags":
        return { items: demoHashtags.filter((h) => h.tag.toLowerCase().includes(bare)), nextCursor: null }
      case "places":
        return {
          items: demoPlaces.filter((p) => p.nameEn.toLowerCase().includes(q) || (p.nameKm ?? "").includes(q)),
          nextCursor: null,
        }
      default:
        return fail(400, "VALIDATION_FAILED", "type must be one of: users, posts, reels, hashtags, places")
    }
  }),
  route("GET", "/hashtags/trending", () => demoHashtags.slice(0, 6)),
  route("GET", "/hashtags", ({ query }) => {
    const q = like(query.get("q") ?? "").replace(/^#/, "")
    return demoHashtags.filter((h) => !q || h.tag.toLowerCase().includes(q))
  }),
  route("GET", "/hashtags/:tag/posts", ({ params, query }) => {
    const tag = like(params.tag).replace(/^#/, "")
    return paginate(
      posts
        .filter((p) => p.visibility === "public" && tagsOf(p.caption).includes(tag))
        .sort(byNewest)
        .map(view),
      query,
    )
  }),
  route("GET", "/hashtags/:tag/reels", ({ params, query }) => {
    const tag = like(params.tag).replace(/^#/, "")
    return paginate(
      demoReels.filter((r: ReelResponse) => tagsOf(r.caption).includes(tag) || tag === "kampot"),
      query,
    )
  }),
  route("GET", "/places", ({ query }) => {
    const q = like(query.get("q") ?? "")
    return demoPlaces.filter((p) => !q || p.nameEn.toLowerCase().includes(q) || (p.nameKm ?? "").includes(q))
  }),
  route("GET", "/places/popular", () => demoPlaces.filter((p) => p.popular)),
  route("GET", "/places/:id", ({ params }) => {
    const p = demoPlaces.find((x) => x.id === params.id) ?? fail(404, "NOT_FOUND", "Place not found.")
    return {
      ...p,
      latitude: null,
      longitude: null,
      postCount: posts.filter((x) => x.place?.id === p.id).length,
      saveCount: savedPlaces.has(p.id) ? 1 : 0,
      savedByMe: savedPlaces.has(p.id),
    }
  }),
  route("GET", "/places/:id/posts", ({ params, query }) =>
    paginate(
      posts
        .filter((x) => x.place?.id === params.id && x.visibility === "public")
        .sort(byNewest)
        .map(view),
      query,
    ),
  ),
  route("PUT", "/places/:id/save", ({ params }) => (savedPlaces.add(params.id), { saved: true })),
  route("DELETE", "/places/:id/save", ({ params }) => (savedPlaces.delete(params.id), { saved: false })),
  route("GET", "/me/places", () => demoPlaces.filter((p) => savedPlaces.has(p.id))),
  route(
    "PUT",
    "/hashtags/:tag/follow",
    ({ params }) => (followedTags.add(like(params.tag)), { tag: params.tag, following: true }),
  ),
  route(
    "DELETE",
    "/hashtags/:tag/follow",
    ({ params }) => (followedTags.delete(like(params.tag)), { tag: params.tag, following: false }),
  ),
  route("GET", "/me/hashtags", () => demoHashtags.filter((h) => followedTags.has(h.tag.toLowerCase()))),

  // ── Sounds ─────────────────────────────────────────────────────
  route("GET", "/sounds", ({ query }) => {
    const q = like(query.get("q") ?? "")
    return sounds.filter(
      (s) => !q || s.title.toLowerCase().includes(q) || (s.artistName ?? "").toLowerCase().includes(q),
    )
  }),
  route("POST", "/sounds", ({ body }) => {
    if (!body?.title?.trim()) fail(400, "VALIDATION_FAILED", "title is required.")
    const s: SoundResponse = {
      id: newId("a500"),
      title: body.title.trim(),
      artistName: body.artistName ?? me().displayName,
      audioUrl: null,
      durationMs: null,
      isLibrary: false,
      useCount: 0,
    }
    sounds.push(s)
    return s
  }),
  route(
    "GET",
    "/sounds/:id",
    ({ params }) => sounds.find((s) => s.id === params.id) ?? fail(404, "NOT_FOUND", "Sound not found."),
  ),
  route("GET", "/sounds/:id/reels", ({ params, query }) => {
    if (!sounds.some((s) => s.id === params.id)) fail(404, "NOT_FOUND", "Sound not found.")
    return paginate(
      demoReels.filter((r) => r.sound?.id === params.id),
      query,
    )
  }),
]
