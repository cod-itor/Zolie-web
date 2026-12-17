/**
 * ZolieAPI contract (https://zolie-api.ditarector.tech/api/v1).
 * Every type mirrors a backend record in dto/request or dto/response one to one:
 * same names, same fields, same nullability. Enum values are lowercase on the wire.
 * Errors are `ApiErrorBody`; lists are `CursorPage<T>` (`?cursor=&limit=`).
 */

export type ID = string
/** ISO-8601 instant, e.g. "2026-12-10T02:35:40.827Z" */
export type ISODate = string
/** Calendar date, e.g. "2000-05-17" */
export type LocalDate = string

export interface CursorPage<T> {
  items: T[]
  nextCursor: string | null
}

export interface ApiErrorBody {
  status: number
  code: ErrorCode
  message: string
}

export type ErrorCode =
  | "VALIDATION_FAILED"
  | "AUTH_REQUIRED"
  | "INVALID_TOKEN"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "PROFILE_REQUIRED"
  | "ACCOUNT_SUSPENDED"
  | "UNDER_18"
  | "DATING_PROFILE_REQUIRED"
  | "NOT_FOUND"
  | "NOT_ACCEPTABLE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "METHOD_NOT_ALLOWED"
  | "CONFLICT"
  | "USERNAME_TAKEN"
  | "EMAIL_TAKEN"
  | "INTRO_ALREADY_SENT"
  | "ALREADY_ACTED"
  | "ALREADY_VOTED"
  | "ALREADY_REPORTED"
  | "ALREADY_ANSWERED"
  | "FILE_TOO_LARGE"
  | "RULE_VIOLATION"
  | "UNDER_13"
  | "POLL_ENDED"
  | "DAILY_PICKS_USED"
  | "RATE_LIMITED"
  | "STORAGE_UNAVAILABLE"
  | "INVALID_CODE"
  | "CODE_EXPIRED"
  | "TOO_MANY_ATTEMPTS"
  | "LOGIN_UNAVAILABLE"
  | "EMAIL_UNAVAILABLE"
  | "INTERNAL_ERROR"
  // client-side only
  | "NETWORK_ERROR"
  | "SESSION_ENDED"

// ── Shared enums ──────────────────────────────────────────────────
export type Visibility = "public" | "followers" | "close_friends" | "private"
export type PostType = "text" | "photo" | "carousel" | "video" | "poll" | "audio"
export type MediaKind = "image" | "video" | "audio"
export type MediaPurpose = "post" | "reel" | "story" | "avatar" | "chat" | "dating" | "sound" | "event"
export type MediaStatus = "uploading" | "processing" | "ready" | "failed"
/** The seven Zolie reactions, sent as emoji. 🙏 = sampeah. */
export type ReactionEmoji = "🙏" | "💜" | "😂" | "🔥" | "👏" | "😍" | "😮"
export type AudienceRule = "everyone" | "followers" | "nobody"
export type FollowStatus = "none" | "requested" | "following"
export type PlaceType = "province" | "city" | "district" | "landmark" | "venue"
export type EventCategory = "festival" | "music" | "food" | "sports" | "market" | "community" | "other"
export type RsvpStatus = "interested" | "going"
export type ReportReason =
  | "spam"
  | "harassment"
  | "nudity"
  | "violence"
  | "hate"
  | "underage"
  | "scam"
  | "fake_profile"
  | "false_info"
  | "illegal_goods"
  | "other"
export type ReportTargetType = "user" | "post" | "reel" | "comment" | "story" | "message"
export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed"
export type Gender = "woman" | "man" | "nonbinary" | "other"
export type LookingFor = "relationship" | "casual" | "friends" | "not_sure"

// ── Users ─────────────────────────────────────────────────────────
export interface UserSummaryResponse {
  id: ID
  username: string
  displayName: string
  avatarUrl: string | null
}

export interface PlaceResponse {
  id: ID
  type: PlaceType
  nameEn: string
  nameKm: string | null
  popular: boolean
}

export interface SettingsResponse {
  isPrivate: boolean
  showOnlineStatus: boolean
  readReceipts: boolean
  dataSaver: boolean
  hideDatingFromFollowing: boolean
  whoCanMessage: AudienceRule
  whoCanMention: AudienceRule
  storyRepliesFrom: AudienceRule
  theme: "system" | "light" | "dark"
  locale: "km" | "en"
}

export interface DatingSummaryResponse {
  eligible: boolean
  status: string | null
}

export interface MeResponse {
  id: ID
  username: string
  displayName: string
  khmerName: string | null
  bio: string | null
  websiteUrl: string | null
  city: string | null
  avatarUrl: string | null
  coverUrl: string | null
  email: string | null
  accountType: "public" | "private"
  role: "user" | "admin"
  status: "active" | "suspended"
  suspendedUntil: ISODate | null
  ageGroup: "teen" | "adult"
  dateOfBirth: LocalDate | null
  followerCount: number
  followingCount: number
  postCount: number
  favoritePlaces: PlaceResponse[]
  settings: SettingsResponse
  dating: DatingSummaryResponse | null
  deleteAfter: ISODate | null
  createdAt: ISODate
}

export interface ProfileResponse {
  id: ID
  username: string
  displayName: string
  khmerName: string | null
  bio: string | null
  websiteUrl: string | null
  city: string | null
  avatarUrl: string | null
  coverUrl: string | null
  isPrivate: boolean
  isMe: boolean
  canView: boolean
  followStatus: FollowStatus
  followsMe: boolean
  isBlockedByMe: boolean
  isOnline: boolean
  followerCount: number
  followingCount: number
  postCount: number
  favoritePlaces: PlaceResponse[]
  mutualFollowers: UserSummaryResponse[]
  mutualFollowerCount: number
  joinedAt: ISODate
}

export interface AvailabilityResponse {
  username: string
  available: boolean
}

export interface FollowResponse {
  followStatus: FollowStatus
}

export interface InterestResponse {
  id: number
  nameEn: string
  nameKm: string | null
}

// ── Auth ──────────────────────────────────────────────────────────
export interface CustomTokenResponse {
  customToken: string
}

export interface EmailCodeSentResponse {
  expiresInSeconds: number
  resendAfterSeconds: number
}

export interface DeletionResponse {
  deleteAfter: ISODate
}

export interface DeviceResponse {
  id: ID
  deviceName: string | null
  platform: string | null
  lastSeenAt: ISODate | null
}

export interface NotificationPreferencesResponse {
  follows: boolean
  likes: boolean
  comments: boolean
  mentions: boolean
  matches: boolean
  messages: boolean
  storyInteractions: boolean
  events: boolean
  pausedUntil: ISODate | null
}

// ── Media ─────────────────────────────────────────────────────────
export interface MediaItemResponse {
  id: ID
  kind: MediaKind
  url: string | null
  width: number | null
  height: number | null
  durationMs: number | null
  /** Author-written alt text (≤ 300 chars), null when none — use as the img alt (V10) */
  altText?: string | null
}

export interface MediaResponse {
  id: ID
  kind: MediaKind
  purpose: string
  status: MediaStatus
  url: string | null
}

export interface UploadUrlResponse {
  mediaId: ID
  uploadUrl: string
  expiresAt: ISODate
}

// ── Posts ─────────────────────────────────────────────────────────
export interface PollOptionResponse {
  id: ID
  text: string
  voteCount: number
  percent: number
}

export interface PollResponse {
  options: PollOptionResponse[]
  totalVotes: number
  endsAt: ISODate | null
  ended: boolean
  allowMultiple: boolean
  resultsHidden: boolean
  votedOptionIds: ID[]
}

export interface SoundResponse {
  id: ID
  title: string
  artistName: string | null
  audioUrl: string | null
  durationMs: number | null
  isLibrary: boolean
  useCount: number
}

export interface PostResponse {
  id: ID
  type: PostType
  caption: string | null
  visibility: Visibility
  author: UserSummaryResponse
  media: MediaItemResponse[]
  poll: PollResponse | null
  place: PlaceResponse | null
  sound: SoundResponse | null
  textBackground: string | null
  textStyle: string | null
  likeCount: number
  commentCount: number
  shareCount: number
  reachCount: number | null
  likedByMe: boolean
  myReaction: ReactionEmoji | null
  topReactions: ReactionEmoji[]
  savedByMe: boolean
  isMine: boolean
  isPinned: boolean
  commentsEnabled: boolean
  hideLikeCount: boolean
  createdAt: ISODate
  updatedAt: ISODate
}

export interface CommentResponse {
  id: ID
  author: UserSummaryResponse
  text: string
  parentId: ID | null
  replyCount: number
  likeCount: number
  likedByMe: boolean
  isMine: boolean
  isAuthor: boolean
  createdAt: ISODate
}

export interface LikeResponse {
  liked: boolean
  reaction: ReactionEmoji | null
  likeCount: number
}

export interface SaveResponse {
  saved: boolean
}

export interface ShareResponse {
  shareCount: number
}

export interface HashtagResponse {
  tag: string
  postCount: number
}

export interface CollectionResponse {
  id: ID
  name: string
  itemCount: number
  createdAt: ISODate
}

export interface SavedItemResponse {
  type: "post" | "reel"
  post: PostResponse | null
  reel: ReelResponse | null
  addedAt: ISODate
}

// ── Reels (Clips) ─────────────────────────────────────────────────
export interface ReelResponse {
  id: ID
  caption: string | null
  status: "processing" | "ready" | "failed"
  visibility: Visibility
  author: UserSummaryResponse
  videoUrl: string | null
  thumbnailUrl: string | null
  durationMs: number
  place: PlaceResponse | null
  sound: SoundResponse | null
  likeCount: number
  commentCount: number
  shareCount: number
  viewCount: number
  likedByMe: boolean
  myReaction: ReactionEmoji | null
  savedByMe: boolean
  isMine: boolean
  commentsEnabled: boolean
  createdAt: ISODate
}

// ── Stories ───────────────────────────────────────────────────────
export type StickerType = "question" | "emoji_slider" | "countdown"

export interface StickerResponse {
  id: ID
  type: StickerType
  prompt: string | null
  emoji: string | null
  endsAt: ISODate | null
  x: number
  y: number
  scale: number
  rotation: number
  answered: boolean
  reminderSet: boolean
  responseCount: number | null
}

export interface StoryResponse {
  id: ID
  author: UserSummaryResponse
  media: MediaItemResponse | null
  text: string | null
  textBackground: string | null
  sharedPost: PostResponse | null
  audience: "everyone" | "close_friends"
  seen: boolean
  isMine: boolean
  viewCount: number | null
  stickers: StickerResponse[]
  createdAt: ISODate
  expiresAt: ISODate
}

export interface StoryRingResponse {
  user: UserSummaryResponse
  hasUnseen: boolean
  isCloseFriends: boolean
  storyCount: number
}

export interface StickerAnswerResponse {
  user: UserSummaryResponse
  text: string | null
  value: number | null
  createdAt: ISODate
}

export interface StickerAnswersResponse {
  items: StickerAnswerResponse[]
  nextCursor: string | null
  responseCount: number
  sliderAverage: number | null
}

// ── Messages ──────────────────────────────────────────────────────
export type ConversationType = "regular" | "dating" | "group"
export type ConversationFolder = "inbox" | "unread" | "requests" | "dating"
export type MessageType =
  "text" | "image" | "voice" | "shared_post" | "shared_reel" | "intro" | "story_reply" | "system"

export interface MessageReactionResponse {
  userId: ID
  emoji: string
}

export interface MessageResponse {
  id: ID
  conversationId: ID
  senderId: ID
  sender: UserSummaryResponse | null
  clientMessageId: ID | null
  type: MessageType
  text: string | null
  media: MediaItemResponse | null
  storyId: ID | null
  sharedPostId: ID | null
  sharedReelId: ID | null
  reactions: MessageReactionResponse[]
  createdAt: ISODate
}

export interface ConversationResponse {
  id: ID
  type: ConversationType
  otherUser: UserSummaryResponse | null
  otherUserOnline: boolean
  title: string | null
  avatarUrl: string | null
  memberCount: number
  myRole: "owner" | "admin" | "member" | null
  lastMessage: MessageResponse | null
  unreadCount: number
  isRequest: boolean
  muted: boolean
  matchId: ID | null
  lastMessageAt: ISODate | null
  createdAt: ISODate
}

export interface GroupMemberResponse {
  user: UserSummaryResponse
  role: "owner" | "admin" | "member"
  isRequest: boolean
  joinedAt: ISODate
}

export interface ReadReceiptResponse {
  conversationId: ID
  readerId: ID
  readUpTo: ISODate
}

export interface NoteResponse {
  user: UserSummaryResponse
  text: string
  isMine: boolean
  createdAt: ISODate
  expiresAt: ISODate
}

// Live (STOMP) events
export interface TypingResponse {
  conversationId: ID
  userId: ID
  typing: boolean
}

export interface MessageReactionEventResponse {
  conversationId: ID
  messageId: ID
  userId: ID
  emoji: string | null
}

export interface ConversationEventResponse {
  conversationId: ID
  event: "created" | "updated" | "members_changed" | "removed"
}

export interface MessageAckResponse {
  clientMessageId: ID
  messageId: ID
  createdAt: ISODate
}

export interface NotificationPushResponse {
  notification: NotificationResponse
  unreadCount: number
}

// ── Notifications ─────────────────────────────────────────────────
export type NotificationType =
  | "follow"
  | "follow_request"
  | "follow_accepted"
  | "post_like"
  | "reel_like"
  | "comment"
  | "comment_like"
  | "mention"
  | "match"
  | "dating_intro"
  | "message"
  | "story_reply"
  | "sticker_response"
  | "countdown_ended"
  | "event_reminder"
  | "report_resolved"
  | "moderation_notice"

export type NotificationTarget =
  "user" | "post" | "reel" | "comment" | "story" | "story_sticker" | "match" | "conversation" | "report" | "event"

export interface NotificationResponse {
  id: ID
  type: NotificationType
  actor: UserSummaryResponse | null
  targetType: NotificationTarget | null
  targetId: ID | null
  read: boolean
  createdAt: ISODate
}

export interface UnreadCountResponse {
  unreadCount: number
}

// ── Events ────────────────────────────────────────────────────────
export interface EventResponse {
  id: ID
  title: string
  description: string | null
  category: EventCategory | null
  coverUrl: string | null
  startsAt: ISODate
  endsAt: ISODate | null
  place: PlaceResponse | null
  venueName: string | null
  isFree: boolean
  priceNote: string | null
  visibility: "public" | "followers"
  showGuestList: boolean
  host: UserSummaryResponse
  interestedCount: number
  goingCount: number
  myRsvp: RsvpStatus | null
  friendsGoing: UserSummaryResponse[]
  friendsGoingCount: number
  isMine: boolean
  createdAt: ISODate
}

// ── Dating (Sneh) ─────────────────────────────────────────────────
export interface PromptAnswerResponse {
  id: ID
  promptId: number
  promptEn: string
  promptKm: string | null
  answer: string
}

export interface DatingPromptResponse {
  id: number
  textEn: string
  textKm: string | null
}

export interface DatingCardResponse {
  userId: ID
  displayName: string
  age: number | null
  bio: string | null
  gender: Gender | null
  lookingFor: LookingFor | null
  education: string | null
  occupation: string | null
  city: string | null
  distanceBand: string | null
  interests: InterestResponse[]
  sharedInterests: InterestResponse[]
  photos: MediaItemResponse[]
  promptAnswers: PromptAnswerResponse[]
}

export interface DatingProfileResponse {
  userId: ID
  status: "active" | "paused" | "off"
  displayName: string
  age: number
  bio: string | null
  gender: Gender
  lookingFor: LookingFor | null
  education: string | null
  occupation: string | null
  city: string | null
  hasLocation: boolean
  showAge: boolean
  showCity: boolean
  showEducation: boolean
  showOccupation: boolean
  showDistance: boolean
  interests: InterestResponse[]
  photos: MediaItemResponse[]
  promptAnswers: PromptAnswerResponse[]
}

export interface DatingPreferencesResponse {
  genders: Gender[]
  minAge: number
  maxAge: number
  maxDistanceKm: number
}

export interface EligibilityResponse {
  eligible: boolean
  reason: "under_18" | "no_profile" | "paused" | "off" | null
}

export interface DiscoveryResponse {
  items: DatingCardResponse[]
  reason: "location_required" | "no_matches_in_range" | "daily_limit_reached" | null
  picksLeft: number
  nextPicksAt: ISODate | null
}

export interface DatingLikeResponse {
  matched: boolean
  matchId: ID | null
  conversationId: ID | null
}

export interface ReceivedLikeResponse {
  profile: DatingCardResponse
  type: "swipe" | "intro"
  introMessage: string | null
  promptAnswer: PromptAnswerResponse | null
  createdAt: ISODate
}

export interface MatchResponse {
  id: ID
  conversationId: ID | null
  profile: DatingCardResponse
  createdAt: ISODate
}

export interface CountResponse {
  count: number
}

// ── Insights ──────────────────────────────────────────────────────
export interface DailyInsightResponse {
  date: LocalDate
  reach: number
  profileVisits: number
  newFollowers: number
}

export interface TopPostResponse {
  postId: ID
  type: PostType
  caption: string | null
  reach: number
  likeCount: number
  commentCount: number
}

export interface AudiencePlaceResponse {
  city: string
  viewers: number
}

export interface InsightsResponse {
  days: number
  accountsReached: number
  profileVisits: number
  newFollowers: number
  daily: DailyInsightResponse[]
  topPosts: TopPostResponse[]
  audience: AudiencePlaceResponse[]
}

// ── Help, reports, admin ──────────────────────────────────────────
export type HelpTopic = "account" | "privacy" | "dating_safety" | "reporting"

export interface HelpArticleResponse {
  id: number
  topic: HelpTopic
  titleEn: string
  titleKm: string | null
  bodyEn: string
  bodyKm: string | null
  popular: boolean
}

export interface ReportResponse {
  id: ID
  targetType: ReportTargetType
  targetId: ID
  reason: ReportReason
  details: string | null
  status: ReportStatus
  resolutionNote: string | null
  createdAt: ISODate
  reviewedAt: ISODate | null
}

export interface AdminReportResponse {
  report: ReportResponse
  reporter: UserSummaryResponse | null
  targetOwner: UserSummaryResponse | null
  targetPreview: string | null
}

export interface ModerationActionResponse {
  id: ID
  action: string
  targetType: string
  targetId: ID
  note: string | null
  adminId: ID | null
  createdAt: ISODate
}

export interface AdminUserResponse {
  id: ID
  username: string
  displayName: string
  email: string | null
  role: "user" | "admin"
  status: "active" | "suspended" | "deleted"
  ageGroup: "teen" | "adult" | null
  suspendedUntil: ISODate | null
  createdAt: ISODate
  reportsAgainst: ReportResponse[]
  actions: ModerationActionResponse[]
}

// ── Requests ──────────────────────────────────────────────────────
export interface SyncRequest {
  username: string
  displayName: string
  dateOfBirth: LocalDate
  termsAccepted: boolean
}

export interface UpdateProfileRequest {
  username?: string
  displayName?: string
  khmerName?: string
  bio?: string
  websiteUrl?: string
  city?: string
  avatarMediaId?: ID
  coverMediaId?: ID
  favoritePlaceIds?: ID[]
  dateOfBirth?: LocalDate
}

export type UpdateSettingsRequest = Partial<SettingsResponse>

export type NotificationPreferencesRequest = Partial<NotificationPreferencesResponse>

export interface UploadUrlRequest {
  kind: MediaKind
  mimeType: string
  sizeBytes: number
  purpose: MediaPurpose
  durationMs?: number
  width?: number
  height?: number
}

export interface PollRequest {
  options: string[]
  endsAt?: ISODate
  allowMultiple?: boolean
  showResultsBeforeVoting?: boolean
}

export interface CreatePostRequest {
  type: PostType
  caption?: string
  mediaIds?: ID[]
  poll?: PollRequest
  taggedUserIds?: ID[]
  visibility?: Visibility
  placeId?: ID
  soundId?: ID
  textBackground?: string
  textStyle?: string
  commentsEnabled?: boolean
  /** mediaId → alt text (≤ 300 chars, this post's media only). Send only non-empty entries (V10). */
  altTexts?: Record<ID, string>
}

export interface UpdatePostRequest {
  caption?: string
  taggedUserIds?: ID[]
  visibility?: Visibility
  placeId?: ID
  commentsEnabled?: boolean
  hideLikeCount?: boolean
  pinned?: boolean
  /** mediaId → alt text (V10) */
  altTexts?: Record<ID, string>
}

export interface CreateReelRequest {
  videoMediaId: ID
  caption?: string
  visibility?: Visibility
  placeId?: ID
  soundId?: ID
  commentsEnabled?: boolean
  taggedUserIds?: ID[]
  /** Server-side trim (ffmpeg) — only sent when NEXT_PUBLIC_REEL_TRIM=on */
  trimStartMs?: number
  trimEndMs?: number
  /** Frame used as the clip's cover */
  coverTimeMs?: number
}

export interface StickerRequest {
  type: StickerType
  prompt?: string
  emoji?: string
  endsAt?: ISODate
  x?: number
  y?: number
  scale?: number
  rotation?: number
}

export interface CreateStoryRequest {
  mediaId?: ID
  text?: string
  textBackground?: string
  sharedPostId?: ID
  audience?: "everyone" | "close_friends"
  stickers?: StickerRequest[]
}

export interface SendMessageRequest {
  clientMessageId?: ID
  type: "text" | "image" | "voice" | "shared_post" | "shared_reel"
  text?: string
  mediaId?: ID
  sharedPostId?: ID
  sharedReelId?: ID
}

export interface CreateGroupRequest {
  title: string
  memberIds: ID[]
  avatarMediaId?: ID
}

export interface UpdateGroupRequest {
  title?: string
  avatarMediaId?: ID
}

export interface EventRequest {
  title: string
  description?: string
  category?: EventCategory
  coverMediaId?: ID
  startsAt: ISODate
  endsAt?: ISODate
  placeId?: ID
  venueName?: string
  isFree?: boolean
  priceNote?: string
  visibility?: "public" | "followers"
  showGuestList?: boolean
}

export type UpdateEventRequest = Partial<EventRequest>

export interface DatingProfileRequest {
  bio?: string
  gender: Gender
  lookingFor?: LookingFor
  education?: string
  occupation?: string
  city?: string
  interestIds?: number[]
  showAge?: boolean
  showCity?: boolean
  showEducation?: boolean
  showOccupation?: boolean
  showDistance?: boolean
}

export interface DatingPreferencesRequest {
  genders?: Gender[]
  minAge?: number
  maxAge?: number
  maxDistanceKm?: number
}

export interface CreateReportRequest {
  targetType: ReportTargetType
  targetId: ID
  reason: ReportReason
  details?: string
}

export interface ModerationActionRequest {
  action: "remove" | "warn" | "suspend" | "unsuspend" | "dismiss"
  suspendedUntil?: ISODate
  note?: string
}

// ── Live events (STOMP) added with the event-driven backend ───────
/** /user/queue/feed */
export type FeedEvent =
  { type: "new_post"; postId: ID; authorId: ID; createdAt: ISODate } | { type: "post_removed"; postId: ID }

/** /user/queue/stories */
export type StoriesEvent =
  { type: "new_story"; storyId: ID; authorId: ID } | { type: "story_removed"; storyId: ID; authorId: ID }

/** /user/queue/posts — only for items sent with SEND /app/watch {posts, reels} */
export type PostsEvent =
  | {
      type: "stats"
      targetType: "post" | "reel"
      id: ID
      likeCount: number
      commentCount: number
      topReactions: ReactionEmoji[]
    }
  | { type: "new_comment"; targetType: "post" | "reel"; id: ID; commentId: ID; parentId: ID | null }
  | { type: "poll"; postId: ID; totalVotes: number; options: { id: ID; voteCount: number; percent: number }[] }

/** /user/queue/media */
export type MediaEvent = { type: "reel_status"; reelId: ID; status: "ready" | "failed" }

/** /user/queue/presence (optional on the server) */
export type PresenceEvent = { type: "presence"; userId: ID; online: boolean }

// ── Suggestions & onboarding (discovery server agent; UI hides these until the API answers) ─────
export type SuggestionReason = "interest" | "nearby" | "mutual" | "follows_you" | "popular"

export interface SuggestedUserResponse {
  user: UserSummaryResponse & { followStatus?: FollowStatus; isVerified?: boolean; verified?: boolean }
  reason: SuggestionReason
  /** Ready-made one-line reason, e.g. "Into Food · Phnom Penh" */
  reasonLabel: string
  mutualName?: string | null
  mutualCount?: number | null
}

/** GET /users/suggested?limit= */
export interface SuggestedUsersResponse {
  items: SuggestedUserResponse[]
}

/** GET /onboarding/suggested-follows */
export interface SuggestedFollowsResponse {
  groups: { interest: { id: number; nameEn: string; nameKm: string | null }; items: SuggestedUserResponse[] }[]
}

/** POST /me/follows/bulk { userIds } (max 30) → per-user follow status */
export interface BulkFollowResponse {
  results?: { userId: ID; followStatus: FollowStatus }[]
}

/** GET /feed/home?tab= */
export type FeedTab = "for_you" | "following" | "nearby"

/**
 * GET /explore items. PROVISIONAL: shape assumed until the discovery agent publishes it —
 * keep all reads of it in one adapter so the switch is a one-line change.
 */
export type ExploreItem = { type: "post"; post: PostResponse } | { type: "reel"; reel: ReelResponse }
