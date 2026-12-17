/**
 * SWR cache keys shared across areas. Use these (not ad-hoc arrays) whenever another area
 * might read or update the same data — e.g. the nav badge reads `keys.unreadNotifications`
 * and the STOMP handler writes it; opening a post reads `keys.post(id)` that a feed hover prefetched.
 * The first element names the resource (useInvalidate matches on it).
 */
import type { ConversationFolder } from "@/types/api"

export const keys = {
  // Feed & posts
  feedHome: ["feed-home"] as const,
  feedPublic: ["feed-public"] as const,
  post: (id: string) => ["post", id] as const,
  comments: (kind: "post" | "reel", id: string) => ["comments", kind, id] as const,
  replies: (commentId: string) => ["replies", commentId] as const,
  // People
  profile: (username: string) => ["profile", username] as const,
  userPosts: (userId: string) => ["user-posts", userId] as const,
  userReels: (userId: string) => ["user-reels", userId] as const,
  followers: (userId: string) => ["followers", userId] as const,
  following: (userId: string) => ["following", userId] as const,
  followRequests: ["follow-requests"] as const,
  // Clips & stories
  reelsFeed: (tab: "for_you" | "following") => ["reels-feed", tab] as const,
  reel: (id: string) => ["reel", id] as const,
  storyRings: ["story-rings"] as const,
  userStories: (userId: string) => ["user-stories", userId] as const,
  // Messages & notifications
  conversations: (folder: ConversationFolder) => ["conversations", folder] as const,
  conversation: (id: string) => ["conversation", id] as const,
  messages: (conversationId: string) => ["messages", conversationId] as const,
  notes: ["notes"] as const,
  notifications: ["notifications"] as const,
  unreadNotifications: ["notifications-unread"] as const,
  // Discovery
  trendingHashtags: ["hashtags-trending"] as const,
  popularPlaces: ["places-popular"] as const,
  events: (filter = "upcoming") => ["events", filter] as const,
  event: (id: string) => ["event", id] as const,
  // Dating
  datingEligibility: ["dating-eligibility"] as const,
}
