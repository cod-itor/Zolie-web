/**
 * Demo routes. Owner: Agent D — profiles, follows, blocks, close friends, settings, collections, saved,
 * insights, reports, help. Real paths (relative to /api/v1), real response shapes.
 * (GET/PATCH /me and email verification are the foundation's, in core.ts.)
 */
import type {
  CollectionResponse,
  FollowStatus,
  PostResponse,
  ReelResponse,
  ReportResponse,
  SavedItemResponse,
  SettingsResponse,
  UserSummaryResponse,
} from "@/types/api"

import {
  createDemoCollections,
  createDemoReports,
  demoBlocks,
  demoCloseFriends,
  demoDevices,
  demoFollowers,
  demoFollowingList,
  demoFollowRequests,
  demoHelp,
  demoInsights,
  demoNotificationPrefs,
  demoProfile,
} from "../data/account"
import { createDemoPosts } from "../data/feed"
import { demoReels } from "../data/media"
import { allUsers, userById, userByName, users } from "../data/users"
import { fail, paginate, route, type MockRoute } from "../router"
import { demoMeNow } from "./core"

const ME = users.me.id
const PRIVATE = new Set([users.sophea.id])

let followStatus = new Map<string, FollowStatus>(demoFollowingList.map((u) => [u.id, "following"]))
let followers: UserSummaryResponse[] = [...demoFollowers]
let requests: UserSummaryResponse[] = [...demoFollowRequests]
let blocks: UserSummaryResponse[] = [...demoBlocks]
let closeFriends: UserSummaryResponse[] = [...demoCloseFriends]
let collections: CollectionResponse[] = createDemoCollections()
let collectionItems: Record<string, SavedItemResponse[]> = {}
let prefs = { ...demoNotificationPrefs }
let reports: ReportResponse[] = createDemoReports()
const posts: PostResponse[] = createDemoPosts()
const reels: ReelResponse[] = structuredClone(demoReels)

function seedCollections() {
  const [p1, p2, p3] = posts
  collectionItems = {
    [collections[0].id]: [p1, p2]
      .filter(Boolean)
      .map((p) => ({ type: "post" as const, post: p, reel: null, addedAt: p.createdAt })),
    [collections[1].id]: [p3]
      .filter(Boolean)
      .map((p) => ({ type: "post" as const, post: p, reel: null, addedAt: p.createdAt })),
  }
}
seedCollections()

/** Reset (tests). */
export function resetAccountDemo() {
  followStatus = new Map(demoFollowingList.map((u) => [u.id, "following"]))
  followers = [...demoFollowers]
  requests = [...demoFollowRequests]
  blocks = [...demoBlocks]
  closeFriends = [...demoCloseFriends]
  collections = createDemoCollections()
  prefs = { ...demoNotificationPrefs }
  reports = createDemoReports()
  seedCollections()
}

const requireUser = (id: string) => userById(id) ?? fail(404, "NOT_FOUND", "User not found.")
const statusOf = (id: string): FollowStatus => followStatus.get(id) ?? "none"
const following = () => allUsers.filter((u) => statusOf(u.id) === "following")

function profileFor(u: UserSummaryResponse) {
  const p = demoProfile(u)
  if (p.isMe) {
    const me = demoMeNow()
    return {
      ...p,
      displayName: me.displayName,
      username: me.username,
      khmerName: me.khmerName,
      bio: me.bio,
      websiteUrl: me.websiteUrl,
      city: me.city,
      isPrivate: me.settings.isPrivate,
      followerCount: followers.length,
      followingCount: following().length,
    }
  }
  const status = statusOf(u.id)
  const blocked = blocks.some((b) => b.id === u.id)
  const isPrivate = PRIVATE.has(u.id)
  return {
    ...p,
    isPrivate,
    followStatus: blocked ? "none" : status,
    followsMe: followers.some((f) => f.id === u.id),
    isBlockedByMe: blocked,
    canView: !blocked && (!isPrivate || status === "following"),
  }
}

const savedItem = (type: "post" | "reel", id: string): SavedItemResponse => {
  const post = type === "post" ? (posts.find((p) => p.id === id) ?? null) : null
  const reel = type === "reel" ? (reels.find((r) => r.id === id) ?? null) : null
  if (!post && !reel) fail(404, "NOT_FOUND", "Not found.")
  return { type, post, reel, addedAt: new Date().toISOString() }
}

export const routes: MockRoute[] = [
  // ── Profiles & follows ──────────────────────────────────────────
  route("GET", "/users/:username", ({ params }) => {
    const me = demoMeNow()
    const u =
      params.username === me.username
        ? users.me
        : (userByName(params.username) ?? fail(404, "NOT_FOUND", "User not found."))
    return profileFor(u)
  }),
  route("GET", "/users/:id/posts", ({ params, query }) =>
    paginate(
      posts.filter((p) => p.author.id === params.id && !p.isPinned),
      query,
    ),
  ),
  route("GET", "/users/:id/posts/pinned", ({ params }) => posts.filter((p) => p.author.id === params.id && p.isPinned)),
  route("GET", "/users/:id/followers", ({ params, query }) => {
    if (params.id === ME) return paginate(followers, query)
    requireUser(params.id)
    return paginate(allUsers.filter((u) => u.id !== params.id).slice(0, 6), query)
  }),
  route("GET", "/users/:id/following", ({ params, query }) => {
    if (params.id === ME) return paginate(following(), query)
    requireUser(params.id)
    return paginate(allUsers.filter((u) => u.id !== params.id).slice(2, 7), query)
  }),
  route("PUT", "/users/:id/follow", ({ params }) => {
    if (params.id === ME) fail(422, "RULE_VIOLATION", "You cannot follow yourself.")
    requireUser(params.id)
    if (statusOf(params.id) === "none") followStatus.set(params.id, PRIVATE.has(params.id) ? "requested" : "following")
    return { followStatus: statusOf(params.id) }
  }),
  route("DELETE", "/users/:id/follow", ({ params }) => {
    followStatus.delete(params.id)
    return { followStatus: "none" }
  }),
  route("PUT", "/users/:id/block", ({ params }) => {
    const u = requireUser(params.id)
    if (!blocks.some((b) => b.id === u.id)) blocks = [u, ...blocks]
    followStatus.delete(u.id)
    followers = followers.filter((f) => f.id !== u.id)
  }),
  route("DELETE", "/users/:id/block", ({ params }) => {
    blocks = blocks.filter((b) => b.id !== params.id)
  }),
  route("GET", "/me/blocks", ({ query }) => paginate(blocks, query)),
  route("GET", "/me/follow-requests", ({ query }) => paginate(requests, query)),
  route("POST", "/me/follow-requests/:id/accept", ({ params }) => {
    const u = requests.find((r) => r.id === params.id) ?? fail(404, "NOT_FOUND", "No such request.")
    requests = requests.filter((r) => r.id !== u.id)
    followers = [u, ...followers]
  }),
  route("DELETE", "/me/follow-requests/:id", ({ params }) => {
    if (!requests.some((r) => r.id === params.id)) fail(404, "NOT_FOUND", "No such request.")
    requests = requests.filter((r) => r.id !== params.id)
  }),
  route("DELETE", "/me/followers/:id", ({ params }) => {
    followers = followers.filter((f) => f.id !== params.id)
  }),
  route("GET", "/me/close-friends", ({ query }) => paginate(closeFriends, query)),
  route("PUT", "/me/close-friends/:id", ({ params }) => {
    const u = requireUser(params.id)
    if (!closeFriends.some((c) => c.id === u.id)) closeFriends = [u, ...closeFriends]
  }),
  route("DELETE", "/me/close-friends/:id", ({ params }) => {
    closeFriends = closeFriends.filter((c) => c.id !== params.id)
  }),

  // ── Saved & collections ─────────────────────────────────────────
  route("GET", "/me/saved", ({ query }) =>
    query.get("type") === "reel"
      ? paginate(
          reels.filter((r) => r.savedByMe),
          query,
        )
      : paginate(
          posts.filter((p) => p.savedByMe),
          query,
        ),
  ),
  route("GET", "/me/collections", () => collections),
  route("POST", "/me/collections", ({ body }) => {
    const name = String(body?.name ?? "").trim()
    if (!name) fail(400, "VALIDATION_FAILED", "name must not be blank")
    const c: CollectionResponse = { id: crypto.randomUUID(), name, itemCount: 0, createdAt: new Date().toISOString() }
    collections = [...collections, c]
    collectionItems[c.id] = []
    return c
  }),
  route("PATCH", "/me/collections/:id", ({ params, body }) => {
    const c = collections.find((x) => x.id === params.id) ?? fail(404, "NOT_FOUND", "Collection not found.")
    c.name = String(body?.name ?? c.name).trim()
    return c
  }),
  route("DELETE", "/me/collections/:id", ({ params }) => {
    collections = collections.filter((c) => c.id !== params.id)
    delete collectionItems[params.id]
  }),
  route("GET", "/me/collections/:id/items", ({ params, query }) => {
    if (!collections.some((c) => c.id === params.id)) fail(404, "NOT_FOUND", "Collection not found.")
    return paginate(collectionItems[params.id] ?? [], query)
  }),
  route("PUT", "/me/collections/:id/items", ({ params, body }) => {
    const c = collections.find((x) => x.id === params.id) ?? fail(404, "NOT_FOUND", "Collection not found.")
    const item = body?.postId ? savedItem("post", body.postId) : savedItem("reel", body?.reelId)
    const list = (collectionItems[c.id] ??= [])
    const id = item.post?.id ?? item.reel?.id
    if (!list.some((x) => (x.post?.id ?? x.reel?.id) === id)) {
      list.unshift(item)
      c.itemCount = list.length
    }
  }),
  route("DELETE", "/me/collections/:id/items", ({ params, query }) => {
    const c = collections.find((x) => x.id === params.id) ?? fail(404, "NOT_FOUND", "Collection not found.")
    const id = query.get("postId") ?? query.get("reelId")
    collectionItems[c.id] = (collectionItems[c.id] ?? []).filter((x) => (x.post?.id ?? x.reel?.id) !== id)
    c.itemCount = collectionItems[c.id].length
  }),

  // ── Settings ────────────────────────────────────────────────────
  route("GET", "/me/settings", () => demoMeNow().settings),
  route("PATCH", "/me/settings", ({ body }) => {
    const me = demoMeNow()
    const next: SettingsResponse = { ...me.settings }
    for (const [k, v] of Object.entries(body ?? {}))
      if (v !== null && v !== undefined && k in next) (next as unknown as Record<string, unknown>)[k] = v
    me.settings = next
    me.accountType = next.isPrivate ? "private" : "public"
    return next
  }),
  route("GET", "/me/notification-preferences", () => prefs),
  route("PUT", "/me/notification-preferences", ({ body }) => {
    for (const [k, v] of Object.entries(body ?? {})) {
      if (v === null || v === undefined || !(k in prefs)) continue
      if (k === "pausedUntil") prefs.pausedUntil = Date.parse(String(v)) > Date.now() ? String(v) : null
      else (prefs as unknown as Record<string, unknown>)[k] = v
    }
    return prefs
  }),
  route("GET", "/me/devices", () => demoDevices),
  route("DELETE", "/me/devices/:token", () => undefined),
  route("POST", "/me/sessions/revoke", () => undefined),
  route("POST", "/me/deletion-request", () => {
    const deleteAfter = new Date(Date.now() + 30 * 86_400_000).toISOString()
    demoMeNow().deleteAfter = deleteAfter
    return { deleteAfter }
  }),
  route("DELETE", "/me/deletion-request", () => {
    demoMeNow().deleteAfter = null
  }),

  // ── Insights, reports, help ─────────────────────────────────────
  route("GET", "/me/insights", ({ query }) => demoInsights(Math.max(1, Math.min(Number(query.get("days")) || 28, 90)))),
  route("POST", "/reports", ({ body }) => {
    if (reports.some((r) => r.targetType === body?.targetType && r.targetId === body?.targetId))
      fail(409, "ALREADY_REPORTED", "You already reported this.")
    const r: ReportResponse = {
      id: crypto.randomUUID(),
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      details: body.details ?? null,
      status: "open",
      resolutionNote: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    }
    reports = [r, ...reports]
    return r
  }),
  route("GET", "/me/reports", ({ query }) => paginate(reports, query)),
  route("GET", "/help/articles", ({ query }) => {
    const topic = query.get("topic")
    return topic ? demoHelp.filter((a) => a.topic === topic) : demoHelp
  }),
]
