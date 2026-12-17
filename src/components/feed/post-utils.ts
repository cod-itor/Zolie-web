/**
 * Pure helpers for posts, polls and comments: optimistic reducers, labels and styles.
 * No React here, so everything can be unit tested.
 */
import type { CommentResponse, LikeResponse, PollResponse, PostResponse, ReactionEmoji, Visibility } from "@/types/api"

export type Copy = { en: string; km: string }

// ── Reactions ──────────────────────────────────────────────────────

/**
 * Optimistic reaction change. `next = null` removes the reaction.
 * Changing from one emoji to another keeps the count; adding adds 1; removing takes 1 away.
 */
export function applyReaction(post: PostResponse, next: ReactionEmoji | null): PostResponse {
  const had = post.myReaction !== null || post.likedByMe
  const delta = next && !had ? 1 : !next && had ? -1 : 0
  let top = post.topReactions
  if (next && !top.includes(next)) top = [next, ...top].slice(0, 3)
  if (!next && post.myReaction && post.likeCount + delta <= 0) top = []
  return {
    ...post,
    myReaction: next,
    likedByMe: next !== null,
    likeCount: Math.max(0, post.likeCount + delta),
    topReactions: top,
  }
}

/** Server answer wins for the viewer's own state and the count. */
export function reconcileLike(post: PostResponse, res: LikeResponse): PostResponse {
  return { ...post, likedByMe: res.liked, myReaction: res.reaction, likeCount: res.likeCount }
}

// ── Polls ──────────────────────────────────────────────────────────

export const percentOf = (votes: number, total: number) => (total > 0 ? Math.round((votes / total) * 100) : 0)

/** Optimistic vote: count it locally, mark it as mine and recompute the percentages. */
export function applyVote(poll: PollResponse, optionId: string): PollResponse {
  if (poll.votedOptionIds.includes(optionId)) return poll
  const firstVote = poll.votedOptionIds.length === 0
  // Single-choice polls: one vote per person. Multi-choice: each option adds a vote but the
  // number of voters (totalVotes) only grows on the first one.
  const totalVotes = poll.totalVotes + (firstVote || !poll.allowMultiple ? 1 : 0)
  const options = poll.options.map((o) => (o.id === optionId ? { ...o, voteCount: o.voteCount + 1 } : o))
  return {
    ...poll,
    totalVotes,
    votedOptionIds: poll.allowMultiple ? [...poll.votedOptionIds, optionId] : [optionId],
    // After voting the server shows results; keep hidden only until then
    resultsHidden: false,
    options: options.map((o) => ({ ...o, percent: percentOf(o.voteCount, totalVotes) })),
  }
}

/** Whether a person can still pick `optionId`. */
export function canVote(poll: PollResponse, optionId: string) {
  if (poll.ended) return false
  if (poll.votedOptionIds.includes(optionId)) return false
  return poll.allowMultiple || poll.votedOptionIds.length === 0
}

/** "2 days left", "5 hours left", "Final results" */
export function pollTimeLeft(poll: PollResponse, now: number): Copy | null {
  if (poll.ended) return { en: "Final results", km: "លទ្ធផលចុងក្រោយ" }
  if (!poll.endsAt) return null
  const ms = new Date(poll.endsAt).getTime() - now
  if (ms <= 0) return { en: "Final results", km: "លទ្ធផលចុងក្រោយ" }
  const h = Math.floor(ms / 3_600_000)
  if (h >= 48) {
    const d = Math.floor(h / 24)
    return { en: `${d} days left`, km: `នៅសល់ ${d} ថ្ងៃ` }
  }
  if (h >= 1) return { en: `${h} ${h === 1 ? "hour" : "hours"} left`, km: `នៅសល់ ${h} ម៉ោង` }
  const m = Math.max(1, Math.floor(ms / 60_000))
  return { en: `${m} min left`, km: `នៅសល់ ${m} នាទី` }
}

// ── Comments ───────────────────────────────────────────────────────

export function toggleCommentLike(c: CommentResponse, liked: boolean): CommentResponse {
  if (c.likedByMe === liked) return c
  return { ...c, likedByMe: liked, likeCount: Math.max(0, c.likeCount + (liked ? 1 : -1)) }
}

/** The person can delete their own comments and every comment on their own post. */
export const canDeleteComment = (c: CommentResponse, ownsContent: boolean) => c.isMine || ownsContent

/** How many comments a delete removes (the comment and all its replies). */
export const removedByDelete = (c: CommentResponse) => 1 + (c.parentId ? 0 : c.replyCount)

// ── Visibility ─────────────────────────────────────────────────────

export const VISIBILITY_LABEL: Record<Visibility, Copy> = {
  public: { en: "Public", km: "សាធារណៈ" },
  followers: { en: "Followers", km: "អ្នកតាមដាន" },
  close_friends: { en: "Close friends", km: "មិត្តជិតស្និទ្ធ" },
  private: { en: "Only me", km: "តែខ្ញុំ" },
}

// ── Text posts ─────────────────────────────────────────────────────

/** Text post backgrounds. The API stores a free string (≤ 20 chars); these are the web's keys. */
export const TEXT_BACKGROUNDS = [
  { id: "sunrise", label: "Sunrise", className: "bg-sunrise" },
  { id: "mekong", label: "Mekong", className: "bg-[linear-gradient(135deg,#0ea5a4,#3b82f6_55%,#7b2ff2)]" },
  { id: "lotus", label: "Lotus", className: "bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)]" },
  { id: "jungle", label: "Jungle", className: "bg-[linear-gradient(135deg,#16a34a,#0ea5a4)]" },
  { id: "night", label: "Night", className: "bg-[linear-gradient(135deg,#1e1b4b,#7b2ff2)]" },
] as const

export type TextBackgroundId = (typeof TEXT_BACKGROUNDS)[number]["id"]

/**
 * Class (or inline colour) for a text post background. Accepts the web keys in any case
 * (old data used "SUNRISE"), a #hex colour from another client, and falls back to sunrise.
 */
export function textBackground(value: string | null | undefined): { className?: string; color?: string } {
  const v = (value ?? "").trim()
  if (/^#[0-9a-f]{3,8}$/i.test(v)) return { color: v }
  const hit = TEXT_BACKGROUNDS.find((b) => b.id === v.toLowerCase())
  return { className: (hit ?? TEXT_BACKGROUNDS[0]).className }
}

export const TEXT_STYLES = [
  { id: "bold", label: { en: "Bold", km: "ដិត" }, className: "font-bold tracking-[-0.01em]" },
  { id: "classic", label: { en: "Classic", km: "បុរាណ" }, className: "font-medium font-serif italic" },
  { id: "mono", label: { en: "Typewriter", km: "ម៉ាស៊ីនអង្គុលីលេខ" }, className: "font-mono font-semibold" },
] as const

export const textStyleClass = (value: string | null | undefined) =>
  (TEXT_STYLES.find((s) => s.id === (value ?? "").toLowerCase()) ?? TEXT_STYLES[0]).className

// ── Misc ───────────────────────────────────────────────────────────

/** Add a post to the top of a list once (no duplicates). */
export function prependUnique<T extends { id: string }>(items: T[], item: T): T[] {
  return [item, ...items.filter((x) => x.id !== item.id)]
}

/** Replace one item by id. */
export function replaceById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.map((x) => (x.id === item.id ? item : x))
}

/** Ids at the head of `fresh` that `current` doesn't have yet (for the "new posts" pill). */
export function newHeadIds(fresh: { id: string }[], current: { id: string }[]): string[] {
  const known = new Set(current.map((p) => p.id))
  const out: string[] = []
  for (const p of fresh) {
    if (known.has(p.id)) break
    out.push(p.id)
  }
  return out
}

/** Absolute link to a post (for copy / share). */
export const postPath = (id: string) => `/post/${id}`

/**
 * Runs a request but, when it fails, waits until at least `ms` have passed since it started.
 * Offline requests fail within a millisecond, so without this the optimistic change is replaced
 * by the rollback before the browser ever paints it. Sync throws become rejections too.
 */
export async function failSlowly<T>(request: () => Promise<T>, ms = 450): Promise<T> {
  const start = Date.now()
  try {
    return await request()
  } catch (e) {
    const left = ms - (Date.now() - start)
    if (left > 0) await new Promise((r) => setTimeout(r, left))
    throw e
  }
}

// ── Live events ────────────────────────────────────────────────────

/**
 * Live stats for a post (absolute numbers from the server). While the viewer's own reaction request is in
 * flight, the like count and top reactions stay as they are (the server's LikeResponse reconciles them).
 * Returns the same object when nothing changed, so memoized cards don't re-render.
 */
export function applyLiveStats(
  p: PostResponse,
  e: { likeCount: number; commentCount: number; topReactions: ReactionEmoji[] },
  reactionInFlight: boolean,
): PostResponse {
  const keepLikes = reactionInFlight || (p.hideLikeCount && !p.isMine)
  const likeCount = keepLikes ? p.likeCount : e.likeCount
  const topReactions = keepLikes ? p.topReactions : e.topReactions
  const same =
    likeCount === p.likeCount &&
    e.commentCount === p.commentCount &&
    topReactions.length === p.topReactions.length &&
    topReactions.every((r, i) => r === p.topReactions[i])
  return same ? p : { ...p, likeCount, commentCount: e.commentCount, topReactions }
}

/** Live poll results. Results the viewer may not see yet (hidden until they vote) stay hidden. */
export function applyLivePoll(
  poll: PollResponse,
  e: { totalVotes: number; options: { id: string; voteCount: number; percent: number }[] },
): PollResponse {
  const hidden = poll.resultsHidden && poll.votedOptionIds.length === 0 && !poll.ended
  if (hidden) return poll.totalVotes === e.totalVotes ? poll : { ...poll, totalVotes: e.totalVotes }
  return {
    ...poll,
    totalVotes: e.totalVotes,
    options: poll.options.map((o) => {
      const n = e.options.find((x) => x.id === o.id)
      return n ? { ...o, voteCount: n.voteCount, percent: n.percent } : o
    }),
  }
}

/** Text posts are posters (text on a background) only when the author picked a background and the text is short. */
export const POSTER_MAX = 150
export const isPoster = (p: Pick<PostResponse, "type" | "textBackground" | "caption">) =>
  p.type === "text" && !!p.textBackground?.trim() && (p.caption?.trim().length ?? 0) <= POSTER_MAX
