/**
 * Response shapes used by the web app.
 * Names follow ZolieAPI (PostResponse, ReelResponse, StoryResponse, …) and the
 * field names bound in the Figma components (caption, createdAt, viewCount,
 * goingCount, lastMessageAt, …). If a field in your backend is named
 * differently, map it once in src/lib/api/* — components never see raw JSON.
 */

export type ID = string
/** ISO-8601 date string, e.g. "2026-11-15T18:20:00+07:00" */
export type ISODate = string

export interface UserSummary {
  id: ID
  username: string
  displayName: string
  avatarUrl: string
  isVerified?: boolean
  isOnline?: boolean
}

export type Audience = "PUBLIC" | "FOLLOWERS" | "CLOSE_FRIENDS" | "ONLY_ME"

export type ReactionType = "SAMPEAH" | "LOVE" | "HAHA" | "FIRE" | "CLAP" | "ADORE" | "WOW"

export type PostType = "TEXT" | "PHOTO" | "CAROUSEL" | "VIDEO" | "POLL" | "AUDIO"

export interface MediaItem {
  url: string
  type: "IMAGE" | "VIDEO"
  width: number
  height: number
  durationMs?: number
  alt?: string
}

export interface PollOption {
  id: ID
  text: string
  voteCount: number
}

export interface Poll {
  options: PollOption[]
  totalVotes: number
  endsAt: ISODate
  myVoteOptionId: ID | null
  /** results stay hidden until the viewer votes */
  hideResultsUntilVote: boolean
}

export interface AudioTrack {
  title: string
  durationMs: number
  /** 0–1 bar heights used to draw the waveform */
  waveform: number[]
}

export interface Place {
  id: ID
  nameEn: string
  nameKm: string
  province: string
  postCount: number
  coverUrl: string
}

export interface PostResponse {
  id: ID
  author: UserSummary
  type: PostType
  caption: string
  /** gradient preset for TEXT posts */
  textBackground?: "SUNRISE" | "MEKONG" | "LOTUS"
  media: MediaItem[]
  poll?: Poll
  audio?: AudioTrack
  audience: Audience
  location?: Pick<Place, "id" | "nameEn"> | null
  createdAt: ISODate
  likeCount: number
  commentCount: number
  shareCount: number
  topReactions: ReactionType[]
  /** first friend who reacted — "Sokha and 1,203 others" */
  reactedByName?: string
  myReaction: ReactionType | null
  isSaved: boolean
}

export interface CommentResponse {
  id: ID
  postId: ID
  author: UserSummary
  text: string
  createdAt: ISODate
  likeCount: number
  likedByMe: boolean
  replyCount: number
  replies?: CommentResponse[]
  isPinned?: boolean
}

export interface Sound {
  id: ID
  title: string
  artist: string
  coverUrl: string
  useCount: number
}

export interface ReelResponse {
  id: ID
  author: UserSummary
  caption: string
  /** poster frame — the web app shows posters until the video loads */
  coverUrl: string
  videoUrl?: string
  durationMs: number
  viewCount: number
  likeCount: number
  commentCount: number
  shareCount: number
  likedByMe: boolean
  savedByMe: boolean
  sound: Sound
  location?: string
  createdAt: ISODate
}

export type StickerType = "QUESTION" | "EMOJI_SLIDER" | "COUNTDOWN"

export interface StorySticker {
  type: StickerType
  prompt: string
  emoji?: string
  endsAt?: ISODate
}

export interface StoryItem {
  id: ID
  mediaUrl: string
  createdAt: ISODate
  caption?: string
  sticker?: StorySticker
  viewCount?: number
}

export interface StoryResponse {
  id: ID
  author: UserSummary
  items: StoryItem[]
  seen: boolean
  closeFriends: boolean
}

export interface ProfileResponse extends UserSummary {
  khmerName?: string
  bio: string
  location?: string
  website?: string
  pronouns?: string
  coverUrl?: string
  isPrivate: boolean
  postCount: number
  followerCount: number
  followingCount: number
  clipCount: number
  isMe: boolean
  isFollowing: boolean
  followRequested: boolean
  followsMe: boolean
  mutualFollowers: UserSummary[]
  highlights: { id: ID; title: string; coverUrl: string }[]
  joinedAt: ISODate
}

export type ConversationType = "DIRECT" | "GROUP" | "SNEH"

export interface ConversationResponse {
  id: ID
  type: ConversationType
  title: string
  avatarUrl: string
  participants: UserSummary[]
  lastMessage: string
  lastMessageAt: ISODate
  unreadCount: number
  isOnline: boolean
  isMuted: boolean
  isRequest: boolean
  isTyping?: boolean
}

export type MessageType = "TEXT" | "IMAGE" | "VOICE" | "SHARED_POST" | "SHARED_CLIP" | "SYSTEM"

export interface MessageResponse {
  id: ID
  conversationId: ID
  sender: UserSummary
  type: MessageType
  text?: string
  mediaUrl?: string
  durationMs?: number
  sharedTitle?: string
  createdAt: ISODate
  status: "SENDING" | "SENT" | "DELIVERED" | "SEEN"
  reaction?: string
}

export type NotificationType =
  | "REACTION"
  | "COMMENT"
  | "FOLLOW"
  | "FOLLOW_REQUEST"
  | "MENTION"
  | "EVENT"
  | "SNEH_MATCH"
  | "STORY_REPLY"
  | "CLIP_MILESTONE"
  | "SYSTEM"

export interface NotificationResponse {
  id: ID
  type: NotificationType
  actors: UserSummary[]
  text: string
  createdAt: ISODate
  read: boolean
  targetThumbUrl?: string
  href: string
}

export interface EventResponse {
  id: ID
  title: string
  description: string
  coverUrl: string
  startsAt: ISODate
  endsAt: ISODate
  venueName: string
  province: string
  category: "FESTIVAL" | "MARKET" | "MUSIC" | "FOOD" | "SPORT" | "COMMUNITY"
  priceText: string
  host: UserSummary
  goingCount: number
  interestedCount: number
  friendsGoingCount: number
  friendsGoing: UserSummary[]
  myRsvp: "GOING" | "INTERESTED" | null
}

export interface DatingPrompt {
  promptEn: string
  answer: string
}

export interface DatingCardResponse {
  id: ID
  name: string
  age: number
  isVerified: boolean
  photos: string[]
  distanceRange: string
  province: string
  job?: string
  lookingFor: string
  prompts: DatingPrompt[]
  interests: string[]
  sharedInterests: string[]
}

export interface SnehMatch {
  id: ID
  card: DatingCardResponse
  matchedAt: ISODate
  lastMessage?: string
  introMessage?: string
}

export type WhoCan = "EVERYONE" | "FOLLOWERS" | "PEOPLE_I_FOLLOW" | "NO_ONE"

export interface SettingsResponse {
  privateAccount: boolean
  activityStatus: boolean
  whoCanMessage: WhoCan
  whoCanMention: WhoCan
  storyRepliesFrom: WhoCan
  hideLikeCounts: boolean
  language: "en" | "km"
  theme: "light" | "dark" | "system"
  dataSaver: boolean
  notifications: Record<string, boolean>
}

export interface DeviceSession {
  id: ID
  device: string
  location: string
  lastActiveAt: ISODate
  current: boolean
  kind: "laptop" | "phone"
}

export interface HashtagResponse {
  tag: string
  postCount: number
  trending?: boolean
}

// ── Trust & Safety (admin) ────────────────────────────────────────
export type ReportReason =
  | "SPAM"
  | "SCAM"
  | "HARASSMENT"
  | "NUDITY"
  | "UNDERAGE"
  | "VIOLENCE"
  | "HATE"
  | "FAKE_PROFILE"
  | "FALSE_INFO"
  | "ILLEGAL_GOODS"
  | "OTHER"

export type ModerationAction = "REMOVE" | "WARN" | "SUSPEND" | "DISMISS"

export interface ReportItem {
  /** Public report number shown to moderators, e.g. "48213" */
  id: ID
  targetType: "POST" | "USER" | "COMMENT" | "REEL" | "MESSAGE" | "STORY"
  /** Short preview of the reported thing */
  targetLabel: string
  targetThumbUrl?: string
  /** Full text or caption shown in the review panel */
  content?: string
  reason: ReportReason
  reporter: string
  owner: UserSummary
  ownerReportsThisWeek: number
  note?: string
  createdAt: ISODate
  status: "PENDING" | "REVIEWED"
  /** Account id for /admin/accounts/[id] */
  ownerAccountId: ID
}

export interface AdminAccount {
  id: ID
  user: UserSummary
  status: "ACTIVE" | "SUSPENDED" | "BANNED"
  suspendedUntil?: ISODate
  email: string
  role: "USER" | "MODERATOR" | "ADMIN"
  ageGroup: string
  joinedAt: ISODate
  snehProfiles: number
  reports: { id: ID; reason: ReportReason; summary: string; status: "pending" | "reviewed" }[]
  history: {
    id: ID
    action: "suspend" | "warn" | "created" | "remove" | "unsuspend"
    at: ISODate
    note: string
    by: string
  }[]
}

export interface AdminLogEntry {
  id: ID
  action: ModerationAction | "UNSUSPEND" | "SNEH_REMOVE"
  target: string
  reason?: ReportReason
  moderator: string
  at: ISODate
}

// ── Insights ──────────────────────────────────────────────────────
export type InsightsRange = 7 | 14 | 28 | 90

export interface InsightsMetric {
  value: number
  /** % change against the previous period of the same length */
  change: number
  /** A few recent points for the sparkline */
  spark: number[]
}

export interface InsightsResponse {
  rangeDays: InsightsRange
  accountsReached: InsightsMetric
  profileVisits: InsightsMetric
  newFollowers: InsightsMetric
  daily: { date: ISODate; reached: number }[]
  topPosts: {
    id: ID
    title: string
    thumbUrl: string
    type: "photo" | "carousel" | "video" | "text"
    reactions: number
    comments: number
    reached: number
  }[]
  viewerLocations: { place: string; percent: number }[]
}
