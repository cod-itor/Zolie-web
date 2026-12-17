/**
 * Data services. Each function returns typed data from src/types/api.ts.
 * Demo mode (no NEXT_PUBLIC_ZOLIE_API_URL) serves the mock data in src/mocks;
 * otherwise the same function calls ZolieAPI. Adjust the paths below to match
 * your backend routes — components never call fetch directly.
 */
import type {
  AdminAccount,
  AdminLogEntry,
  CommentResponse,
  ConversationResponse,
  DatingCardResponse,
  EventResponse,
  HashtagResponse,
  InsightsRange,
  InsightsResponse,
  MessageResponse,
  NotificationResponse,
  Place,
  PostResponse,
  ProfileResponse,
  ReelResponse,
  ReportItem,
  SettingsResponse,
  SnehMatch,
  StoryResponse,
  UserSummary,
} from "@/types/api"
import * as M from "@/mocks"

import { apiFetch } from "./client"
import { USE_MOCKS } from "./config"

const mock = <T>(data: T): Promise<T> => Promise.resolve(structuredClone(data))

export type FeedTab = "for-you" | "following" | "nearby"

// ── Users & profiles ───────────────────────────────────────────────
export const getMe = (): Promise<ProfileResponse> => (USE_MOCKS ? mock(M.myProfile) : apiFetch("/api/v1/users/me"))

export async function getProfile(username: string): Promise<ProfileResponse | null> {
  if (USE_MOCKS) {
    const known = M.profiles[username]
    if (known) return mock(known)
    const user = Object.values(M.users).find((u) => u.username === username)
    if (!user) return null
    return mock({
      ...user,
      bio: "Sharing everyday moments around Cambodia.",
      location: "Phnom Penh",
      coverUrl: "/images/photos/independence.webp",
      isPrivate: false,
      postCount: 86,
      followerCount: 1_340,
      followingCount: 402,
      clipCount: 9,
      isMe: false,
      isFollowing: false,
      followRequested: false,
      followsMe: false,
      mutualFollowers: [M.users.dara, M.users.malis],
      highlights: [],
      joinedAt: "2025-02-01T09:00:00+07:00",
    } satisfies ProfileResponse)
  }
  return apiFetch(`/api/v1/users/${encodeURIComponent(username)}`)
}

export const getSuggestedUsers = () =>
  USE_MOCKS ? mock(M.suggestedUsers) : apiFetch<typeof M.suggestedUsers>("/api/v1/users/suggested")

export const getFollowers = (username: string) =>
  USE_MOCKS ? mock(M.followers) : apiFetch<typeof M.followers>(`/api/v1/users/${username}/followers`)

export const searchPeople = (q: string): Promise<UserSummary[]> =>
  USE_MOCKS
    ? mock(
        Object.values(M.users).filter(
          (u) => u.id !== M.me.id && `${u.displayName} ${u.username}`.toLowerCase().includes(q.toLowerCase()),
        ),
      )
    : apiFetch(`/api/v1/search/people?q=${encodeURIComponent(q)}`)

// ── Posts ──────────────────────────────────────────────────────────
export const getFeed = (tab: FeedTab = "for-you"): Promise<PostResponse[]> =>
  USE_MOCKS ? mock(M.posts) : apiFetch(`/api/v1/posts/feed?tab=${tab}`)

export async function getPost(id: string): Promise<PostResponse | null> {
  if (USE_MOCKS) return mock(M.posts.find((p) => p.id === id) ?? null)
  return apiFetch(`/api/v1/posts/${id}`)
}

export const getComments = (postId: string): Promise<CommentResponse[]> =>
  USE_MOCKS ? mock(M.comments) : apiFetch(`/api/v1/posts/${postId}/comments`)

export const getProfileGrid = (username: string) =>
  USE_MOCKS ? mock(M.gridPosts) : apiFetch<typeof M.gridPosts>(`/api/v1/users/${username}/posts?view=grid`)

export const getTrendingHashtags = (): Promise<HashtagResponse[]> =>
  USE_MOCKS ? mock(M.trendingHashtags) : apiFetch("/api/v1/hashtags/trending")

export const getPlaces = (): Promise<Place[]> => (USE_MOCKS ? mock(M.places) : apiFetch("/api/v1/places"))

// ── Clips & stories ────────────────────────────────────────────────
export const getReels = (): Promise<ReelResponse[]> => (USE_MOCKS ? mock(M.reels) : apiFetch("/api/v1/reels/feed"))

export const getStories = (): Promise<StoryResponse[]> =>
  USE_MOCKS ? mock(M.stories) : apiFetch("/api/v1/stories/feed")

// ── Messages ───────────────────────────────────────────────────────
export const getConversations = (): Promise<ConversationResponse[]> =>
  USE_MOCKS ? mock(M.conversations) : apiFetch("/api/v1/conversations")

export async function getMessages(conversationId: string): Promise<MessageResponse[]> {
  if (USE_MOCKS) return mock(M.messages[conversationId] ?? [])
  return apiFetch(`/api/v1/conversations/${conversationId}/messages`)
}

// ── Notifications ──────────────────────────────────────────────────
export const getNotifications = (): Promise<NotificationResponse[]> =>
  USE_MOCKS ? mock(M.notifications) : apiFetch("/api/v1/notifications")

// ── Events ─────────────────────────────────────────────────────────
export const getEvents = (): Promise<EventResponse[]> => (USE_MOCKS ? mock(M.events) : apiFetch("/api/v1/events"))

export async function getEvent(id: string): Promise<EventResponse | null> {
  if (USE_MOCKS) return mock(M.events.find((e) => e.id === id) ?? null)
  return apiFetch(`/api/v1/events/${id}`)
}

// ── Sneh (dating) ──────────────────────────────────────────────────
export const getDatingCards = (): Promise<DatingCardResponse[]> =>
  USE_MOCKS ? mock(M.datingCards) : apiFetch("/api/v1/sneh/picks")

export const getSnehMatches = (): Promise<SnehMatch[]> =>
  USE_MOCKS ? mock(M.snehMatches) : apiFetch("/api/v1/sneh/matches")

// ── Settings, insights, admin ──────────────────────────────────────
export const getSettings = (): Promise<SettingsResponse> =>
  USE_MOCKS ? mock(M.settings) : apiFetch("/api/v1/settings")

export const getInsights = (range: InsightsRange = 14): Promise<InsightsResponse> =>
  USE_MOCKS ? mock(M.insightsFor(range)) : apiFetch(`/api/v1/insights?range=${range}d`)

// Trust & Safety — only reachable for moderator accounts on the backend
export interface ReportQueue {
  items: ReportItem[]
  pendingTotal: number
  oldestPendingAt: string
}

export const getReportQueue = (): Promise<ReportQueue> =>
  USE_MOCKS ? mock({ items: M.reportQueue, ...M.reportQueueMeta }) : apiFetch("/api/v1/admin/reports")

export async function getAdminAccount(id: string): Promise<AdminAccount | null> {
  if (!USE_MOCKS) return apiFetch(`/api/v1/admin/accounts/${encodeURIComponent(id)}`)
  const known = M.adminAccounts[id]
  if (known) return mock(known)
  // Build a simple record for anyone else in the queue
  const fromQueue = M.reportQueue.filter((r) => r.ownerAccountId === id)
  if (!fromQueue.length) return null
  const first = fromQueue[0]
  return mock<AdminAccount>({
    id,
    user: first.owner,
    status: "ACTIVE",
    email: `${first.owner.username.slice(0, 1)}***@gmail.com`,
    role: "USER",
    ageGroup: "adult",
    joinedAt: "2026-09-18T10:00:00+07:00",
    snehProfiles: 0,
    reports: fromQueue.map((r) => ({
      id: r.id,
      reason: r.reason,
      summary: r.note ?? r.targetLabel,
      status: r.status === "PENDING" ? "pending" : "reviewed",
    })),
    history: [
      {
        id: "h1",
        action: "created",
        at: "2026-09-18T10:00:00+07:00",
        note: "Signed up with phone number",
        by: "system",
      },
    ],
  })
}

export async function getAdminAccounts(): Promise<AdminAccount[]> {
  if (!USE_MOCKS) return apiFetch("/api/v1/admin/accounts?flagged=true")
  const ids = [...new Set(M.reportQueue.map((r) => r.ownerAccountId))]
  const all = await Promise.all(ids.map(getAdminAccount))
  return all.filter((a): a is AdminAccount => a !== null)
}

export const getAdminLog = (): Promise<AdminLogEntry[]> =>
  USE_MOCKS ? mock(M.adminLog) : apiFetch("/api/v1/admin/actions")
