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
  /** Discovery release: the viewer's follow state (null for guests / on some lists) */
  followStatus?: FollowStatus | null
  isMe?: boolean | null
  verified?: boolean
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
  /** Discovery release */
  verified?: boolean
  isCloseFriend?: boolean
  /** API 1eda89c: null for guests and on your own profile */
  isMutedByMe?: boolean | null
  isRestrictedByMe?: boolean | null
  mute?: { posts: boolean; stories: boolean; notes: boolean } | null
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
export type StickerType = "question" | "emoji_slider" | "countdown" | "poll" | "quiz" | "link" | "mention"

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
  /** V9 adds "deactivated" (owner paused the account) and "deleting" (scheduled deletion) */
  status: "active" | "suspended" | "deactivated" | "deleting" | "deleted"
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
  user: UserSummaryResponse
  reason: SuggestionReason
  /** Ready-made one-line reason, e.g. "Into Food · Phnom Penh" */
  reasonLabel: string
  mutualName: string | null
  mutualCount: number | null
}

/** GET /users/suggested?limit= */
export interface SuggestedUsersResponse {
  items: SuggestedUserResponse[]
}

/** GET /onboarding/suggested-follows */
export interface SuggestedFollowsResponse {
  groups: {
    /** null for groups that aren't about one interest (e.g. popular nearby) */
    interest: { id: number; nameEn: string; nameKm: string | null } | null
    title: string
    titleKm: string | null
    items: SuggestedUserResponse[]
  }[]
}

/** POST /me/follows/bulk { userIds } (1–30) */
export interface BulkFollowResponse {
  results: { userId: ID; followStatus: FollowStatus }[]
  following: number
  requested: number
}

/** GET /explore/interests (chips) */
export interface ExploreInterestResponse {
  id: number
  nameEn: string
  nameKm: string | null
  count: number
  isMine: boolean
}

/** PUT|DELETE /hashtags/{tag}/follow */
export interface HashtagFollowResponse {
  tag: string
  following: boolean
}

/** GET /places/{id} (guests allowed), GET /me/places */
export interface PlaceDetailResponse extends PlaceResponse {
  latitude: number | null
  longitude: number | null
  postCount: number
  saveCount: number
  savedByMe: boolean
}

/** GET /feed/home?tab= */
export type FeedTab = "for_you" | "following" | "nearby"

/** GET /explore items (discovery release): the other field is null */
export type ExploreItem =
  { type: "post"; post: PostResponse; reel: null } | { type: "reel"; reel: ReelResponse; post: null }

/** POST /auth/not-me (login-alert email link) */
export interface NotMeResponse {
  sessionsRevoked: boolean
  resetPasswordSuggested: boolean
  message: string
}

// ── Comments (V10) ──
/** Fields added to CommentResponse in V10 (merged into the interface above). */
export interface CommentResponse {
  /** The author changed the text after posting */
  edited?: boolean
  editedAt?: ISODate | null
  /** Pinned by the post / Reel owner (listed first) */
  isPinned?: boolean
  /** Only the owner sees these: held back by hidden words until approved */
  reviewStatus?: "pending_approval" | "hidden" | null
}

// ── Stories & highlights (V10) ──
// (merged into the Stories interfaces above; StickerType gained poll / quiz / link / mention)

/** One choice of a poll or quiz sticker (counts are visible after voting, or to the owner) */
export interface StickerOptionResponse {
  index: number
  text: string
  voteCount: number | null
  percent: number | null
}

export interface StickerResponse {
  options: StickerOptionResponse[] | null
  /** The option I voted for (poll / quiz) */
  myOption: number | null
  /** Quiz: the right choice — sent once I voted, or to the owner */
  correctOption: number | null
  isCorrect: boolean | null
  /** Link sticker */
  url: string | null
  /** Mention sticker */
  mentionedUser: UserSummaryResponse | null
}

export interface StoryResponse {
  sharedReel: ReelResponse | null
  myReaction: ReactionEmoji | null
}

export interface StickerAnswerResponse {
  /** Poll / quiz vote (index) */
  option: number | null
}

export interface StickerRequest {
  /** poll / quiz: 2–4 choices (≤ 40 characters) */
  options?: string[]
  /** quiz: index of the right choice */
  correctOption?: number
  /** link: http(s) address */
  url?: string
  /** mention: the account to mention */
  userId?: ID
}

export interface CreateStoryRequest {
  sharedReelId?: ID
}

export interface HighlightResponse {
  id: ID
  title: string
  cover: MediaItemResponse | null
  storyCount: number
  createdAt: ISODate
  updatedAt: ISODate
}

export interface HighlightDetailResponse {
  id: ID
  title: string
  owner: UserSummaryResponse
  cover: MediaItemResponse | null
  stories: StoryResponse[]
  createdAt: ISODate
  updatedAt: ISODate
}

/** POST / PATCH /me/highlights (storyIds only when creating) */
export interface HighlightRequest {
  title?: string
  coverMediaId?: ID
  coverStoryId?: ID
  storyIds?: ID[]
}

// ── Account & privacy (V9/V10) ──
/** PUT /users/{id}/mute body: no body = mute posts, stories and notes; explicit flags mute only those */
export interface MuteRequest {
  posts?: boolean
  stories?: boolean
  notes?: boolean
}

export interface MuteResponse {
  user: UserSummaryResponse
  posts: boolean
  stories: boolean
  notes: boolean
  mutedAt: ISODate
}

export interface HiddenWordsRequest {
  /** Replaces the whole list. Up to 100 words, phrases or emojis */
  words?: string[]
  /** Also hide comments and message requests with common offensive words */
  hideOffensive?: boolean
}

export interface HiddenWordsResponse {
  words: string[]
  hideOffensive: boolean
}

export type DataExportStatus = "none" | "queued" | "running" | "ready" | "failed" | "expired"

export interface DataExportResponse {
  id: ID | null
  status: DataExportStatus
  requestedAt: ISODate | null
  completedAt: ISODate | null
  sizeBytes: number | null
  downloadUrl: string | null
  expiresAt: ISODate | null
  nextAllowedAt: ISODate | null
}

export interface LoginEventResponse {
  id: ID
  method: "password" | "email_code" | "device"
  deviceName: string | null
  platform: "android" | "ios" | "web" | "unknown"
  /** e.g. "IP 203.144.•.•" */
  network: string | null
  newDevice: boolean
  disowned: boolean
  createdAt: ISODate
  /** This browser/device's own session (API 1eda89c+) */
  current?: boolean
}

// ── Admin (V9) ──────────────────────────────────────────────────────
/** Fields V9 added to GET /admin/users/{id} (merged into AdminUserResponse above). Status can also be "deactivated". */
export interface AdminUserResponse {
  verified: boolean
  verifiedAt: ISODate | null
  deactivatedAt: ISODate | null
  deleteAfter: ISODate | null
  lastActiveAt: ISODate | null
}

/** Row in GET /admin/users (search accounts) */
export interface AdminUserRowResponse {
  id: ID
  username: string
  displayName: string
  email: string | null
  avatarUrl: string | null
  role: "user" | "admin"
  status: "active" | "suspended" | "deactivated"
  verified: boolean
  suspendedUntil: ISODate | null
  /** Set while the account is scheduled for deletion */
  deleteAfter: ISODate | null
  followerCount: number
  postCount: number
  lastActiveAt: ISODate | null
  createdAt: ISODate
}

/** GET /admin/users ?status= filter ("deleting" = scheduled for deletion) */
export type AdminUserStatusFilter = "active" | "suspended" | "deactivated" | "deleting"

/** POST /admin/users/{id}/actions */
export interface AdminUserActionRequest {
  action: "warn" | "suspend" | "unsuspend" | "verify" | "unverify" | "force_logout"
  suspendedUntil?: ISODate
  note?: string
}

/** Row in GET /admin/actions (actions log, newest first) */
export interface AdminActionResponse {
  id: ID
  /** e.g. remove_content, warn_user, suspend_user, unsuspend_user, dismiss_report, verify_user, unverify_user, force_logout */
  action: string
  admin: UserSummaryResponse | null
  targetType: string
  targetId: ID
  targetUser: UserSummaryResponse | null
  reportId: ID | null
  note: string | null
  createdAt: ISODate
}

/** GET /admin/stats */
export interface AdminStatsResponse {
  openReports: number
  openReportsByReason: Partial<Record<ReportReason, number>>
  newUsersToday: number
  newUsers7d: number
  activeUsers24h: number
  postsToday: number
  generatedAt: ISODate
}

// ── Messaging (b909494) ──
/** Quoted message on a reply (`unavailable` when the original was unsent / hidden) */
export interface ReplyPreviewResponse {
  id: ID
  senderId: ID
  senderName: string | null
  type: MessageType
  text: string | null
  unavailable: boolean
}

export interface LinkPreviewResponse {
  url: string
  title: string | null
  description: string | null
  imageUrl: string | null
}

/** Per participant: how far they have read / received (ConversationResponse.readStates) */
export interface ReadStateResponse {
  userId: ID
  lastReadMessageId: ID | null
  lastReadAt: ISODate | null
  deliveredAt: ISODate | null
}

/** Fields b909494 added to MessageResponse (merged into the interface above) */
export interface MessageResponse {
  replyTo?: ReplyPreviewResponse | null
  forwarded?: boolean
  edited?: boolean
  editedAt?: ISODate | null
  /** Unsent for everyone: text / media are gone, render a ghost bubble */
  removed?: boolean
  linkPreview?: LinkPreviewResponse | null
  storyReaction?: string | null
}

/** Fields b909494 added to ConversationResponse (merged into the interface above) */
export interface ConversationResponse {
  pinned?: boolean
  otherUserLastActiveAt?: ISODate | null
  readStates?: ReadStateResponse[]
}

export interface SendMessageRequest {
  replyToMessageId?: ID
}

/** PATCH /messages/{id} — within 15 minutes of sending */
export interface EditMessageRequest {
  text: string
}

/** POST /messages/{id}/forward — up to 5 conversations */
export interface ForwardMessageRequest {
  conversationIds: ID[]
}

/** /user/queue/messages also carries these two (besides plain MessageResponse) */
export interface MessageUpdatedEvent {
  event: "message_updated"
  message: MessageResponse
}
export interface MessageRemovedEvent {
  event: "message_removed"
  conversationId: ID
  messageId: ID
  /** false = I deleted it for me (only my own sessions get this) */
  forEveryone: boolean
}

/** /user/queue/receipts: ReadReceiptResponse now has type "read"; this one is "delivered" */
export interface ReadReceiptResponse {
  type?: "read"
}
export interface DeliveryReceiptResponse {
  type: "delivered"
  conversationId: ID
  userId: ID
  deliveredUpTo: ISODate
}

/** /user/queue/presence */
export interface PresenceEventResponse {
  type: "presence"
  userId: ID
  online: boolean
  lastActiveAt: ISODate | null
}

/** GET /notifications?grouped=true — same-target likes / reactions / comments within 24 h as one item */
export interface GroupedNotificationResponse extends NotificationResponse {
  /** Up to 3 people, newest first */
  actors: UserSummaryResponse[]
  /** How many different people are in the group */
  actorCount: number
}
