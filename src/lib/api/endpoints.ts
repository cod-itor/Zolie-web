/**
 * Every ZolieAPI route the website uses, typed against src/types/api.ts.
 * Paths are relative to /api/v1 and match the backend controllers one to one.
 * Components and hooks call these (directly or through src/lib/api/hooks.ts) — never fetch().
 */
import type {
  AdminActionResponse,
  AdminReportResponse,
  AdminStatsResponse,
  AdminUserActionRequest,
  AdminUserRowResponse,
  AdminUserStatusFilter,
  DataExportResponse,
  HiddenWordsRequest,
  HiddenWordsResponse,
  LoginEventResponse,
  MuteRequest,
  MuteResponse,
  AdminUserResponse,
  AvailabilityResponse,
  CollectionResponse,
  CommentResponse,
  ConversationFolder,
  ConversationResponse,
  CountResponse,
  GroupedNotificationResponse,
  CreateGroupRequest,
  CreatePostRequest,
  CreateReelRequest,
  CreateReportRequest,
  CreateStoryRequest,
  CursorPage,
  CustomTokenResponse,
  DatingCardResponse,
  DatingLikeResponse,
  DatingPreferencesRequest,
  DatingPreferencesResponse,
  DatingProfileRequest,
  DatingProfileResponse,
  DatingPromptResponse,
  DeletionResponse,
  DeviceResponse,
  DiscoveryResponse,
  EligibilityResponse,
  EmailCodeSentResponse,
  EventCategory,
  EventRequest,
  EventResponse,
  BulkFollowResponse,
  NotMeResponse,
  ExploreInterestResponse,
  HashtagFollowResponse,
  PlaceDetailResponse,
  ExploreItem,
  FeedTab,
  FollowResponse,
  SuggestedFollowsResponse,
  SuggestedUsersResponse,
  GroupMemberResponse,
  HashtagResponse,
  HelpArticleResponse,
  HelpTopic,
  ID,
  InsightsResponse,
  InterestResponse,
  LikeResponse,
  MatchResponse,
  MediaResponse,
  MeResponse,
  MessageResponse,
  ModerationActionRequest,
  NoteResponse,
  NotificationPreferencesRequest,
  NotificationPreferencesResponse,
  NotificationResponse,
  PlaceResponse,
  PollResponse,
  PostResponse,
  ProfileResponse,
  ReactionEmoji,
  ReadReceiptResponse,
  ReceivedLikeResponse,
  ReelResponse,
  ReportResponse,
  ReportStatus,
  RsvpStatus,
  SaveResponse,
  SavedItemResponse,
  SendMessageRequest,
  SettingsResponse,
  ShareResponse,
  SoundResponse,
  StickerAnswersResponse,
  StoryResponse,
  StoryRingResponse,
  SyncRequest,
  UnreadCountResponse,
  UpdateEventRequest,
  UpdateGroupRequest,
  UpdatePostRequest,
  UpdateProfileRequest,
  UpdateSettingsRequest,
  UploadUrlRequest,
  UploadUrlResponse,
  UserSummaryResponse,
  HighlightDetailResponse,
  HighlightRequest,
  HighlightResponse,
  StickerResponse,
} from "@/types/api"

import { del, get, patch, post, put } from "./client"

/** Cursor paging params shared by every list endpoint */
export type Page = { cursor?: string | null; limit?: number }

const enc = encodeURIComponent

// ── Auth (public) ──────────────────────────────────────────────────
export const auth = {
  usernameAvailability: (username: string) => get<AvailabilityResponse>(`/usernames/${enc(username)}/availability`),
  passwordLogin: (identifier: string, password: string) =>
    post<CustomTokenResponse>("/auth/password-login", { identifier, password }, { auth: "none" }),
  sendEmailCode: (identifier: string, purpose: "login" | "reset_password") =>
    post<EmailCodeSentResponse>("/auth/email-codes", { identifier, purpose }, { auth: "none" }),
  emailCodeLogin: (identifier: string, code: string) =>
    post<CustomTokenResponse>("/auth/email-codes/login", { identifier, code }, { auth: "none" }),
  resetPassword: (identifier: string, code: string, newPassword: string) =>
    post<void>("/auth/password-reset", { identifier, code, newPassword }, { auth: "none" }),
  /** "That wasn't me" link from a login-alert email: logs out every device of that account */
  notMe: (token: string) => post<NotMeResponse>("/auth/not-me", { token }, { auth: "none" }),
}

// ── Me / account ───────────────────────────────────────────────────
export const me = {
  get: () => get<MeResponse>("/me"),
  sync: (body: SyncRequest) => post<MeResponse>("/me/sync", body),
  update: (body: UpdateProfileRequest) => patch<MeResponse>("/me", body),
  requestDeletion: (reason?: string) => post<DeletionResponse>("/me/deletion-request", { reason }),
  cancelDeletion: () => del<void>("/me/deletion-request"),
  deleteNow: () => del<void>("/me"),
  revokeOtherSessions: () => post<void>("/me/sessions/revoke"),
  sendEmailVerification: () => post<EmailCodeSentResponse>("/me/email-verification"),
  confirmEmailVerification: (code: string) => post<void>("/me/email-verification/confirm", { code }),
  interests: () => get<InterestResponse[]>("/me/interests"),
  setInterests: (interestIds: number[]) => put<InterestResponse[]>("/me/interests", { interestIds }),
  settings: () => get<SettingsResponse>("/me/settings"),
  updateSettings: (body: UpdateSettingsRequest) => patch<SettingsResponse>("/me/settings", body),
  notificationPreferences: () => get<NotificationPreferencesResponse>("/me/notification-preferences"),
  updateNotificationPreferences: (body: NotificationPreferencesRequest) =>
    put<NotificationPreferencesResponse>("/me/notification-preferences", body),
  devices: () => get<DeviceResponse[]>("/me/devices"),
  removeDevice: (token: string) => del<void>(`/me/devices/${enc(token)}`),
  insights: (days: number) => get<InsightsResponse>("/me/insights", { days }),
  saved: (type: "post" | "reel", page: Page = {}) =>
    get<CursorPage<PostResponse> | CursorPage<ReelResponse>>("/me/saved", { type, ...page }),
  blocks: (page: Page = {}) => get<CursorPage<UserSummaryResponse>>("/me/blocks", page),
  closeFriends: (page: Page = {}) => get<CursorPage<UserSummaryResponse>>("/me/close-friends", page),
  addCloseFriend: (userId: ID) => put<void>(`/me/close-friends/${userId}`),
  removeCloseFriend: (userId: ID) => del<void>(`/me/close-friends/${userId}`),
  followRequests: (page: Page = {}) => get<CursorPage<UserSummaryResponse>>("/me/follow-requests", page),
  acceptFollowRequest: (userId: ID) => post<void>(`/me/follow-requests/${userId}/accept`),
  declineFollowRequest: (userId: ID) => del<void>(`/me/follow-requests/${userId}`),
  removeFollower: (userId: ID) => del<void>(`/me/followers/${userId}`),
  /** Hashtags I follow */
  hashtags: () => get<HashtagResponse[]>("/me/hashtags"),
  /** Places I saved */
  places: () => get<PlaceDetailResponse[]>("/me/places"),
  /** Follow several people at once (onboarding), max 30 */
  followMany: (userIds: ID[]) => post<BulkFollowResponse>("/me/follows/bulk", { userIds }),
  reports: (page: Page = {}) => get<CursorPage<ReportResponse>>("/me/reports", page),
  setNote: (text: string) => put<NoteResponse>("/me/note", { text }),
  deleteNote: () => del<void>("/me/note"),
  // Account & privacy (V9/V10)
  muted: (page: Page = {}) => get<CursorPage<MuteResponse>>("/me/muted", page),
  restricted: (page: Page = {}) => get<CursorPage<UserSummaryResponse>>("/me/restricted", page),
  hiddenWords: () => get<HiddenWordsResponse>("/me/hidden-words"),
  setHiddenWords: (body: HiddenWordsRequest) => put<HiddenWordsResponse>("/me/hidden-words", body),
  loginActivity: (page: Page = {}) => get<CursorPage<LoginEventResponse>>("/me/login-activity", page),
  loginNotMe: (id: ID) => post<NotMeResponse>(`/me/login-activity/${id}/not-me`),
  dataExport: () => get<DataExportResponse>("/me/data-export"),
  requestDataExport: () => post<DataExportResponse>("/me/data-export"),
  deactivate: () => post<void>("/me/deactivate"),
}

export const interests = {
  all: () => get<InterestResponse[]>("/interests"),
}

// ── Users & follows ────────────────────────────────────────────────
export const users = {
  profile: (username: string) => get<ProfileResponse>(`/users/${enc(username)}`),
  followers: (userId: ID, page: Page = {}) => get<CursorPage<UserSummaryResponse>>(`/users/${userId}/followers`, page),
  following: (userId: ID, page: Page = {}) => get<CursorPage<UserSummaryResponse>>(`/users/${userId}/following`, page),
  posts: (userId: ID, page: Page = {}) => get<CursorPage<PostResponse>>(`/users/${userId}/posts`, page),
  pinnedPosts: (userId: ID) => get<PostResponse[]>(`/users/${userId}/posts/pinned`),
  reels: (userId: ID, page: Page = {}) => get<CursorPage<ReelResponse>>(`/users/${userId}/reels`, page),
  stories: (userId: ID) => get<StoryResponse[]>(`/users/${userId}/stories`),
  follow: (userId: ID) => put<FollowResponse>(`/users/${userId}/follow`),
  unfollow: (userId: ID) => del<FollowResponse>(`/users/${userId}/follow`),
  block: (userId: ID) => put<void>(`/users/${userId}/block`),
  unblock: (userId: ID) => del<void>(`/users/${userId}/block`),
  // Account & privacy (V9/V10)
  mute: (userId: ID, body?: MuteRequest) => put<MuteResponse>(`/users/${userId}/mute`, body),
  unmute: (userId: ID) => del<void>(`/users/${userId}/mute`),
  restrict: (userId: ID) => put<void>(`/users/${userId}/restrict`),
  unrestrict: (userId: ID) => del<void>(`/users/${userId}/restrict`),
  /** People you might like (rail card, in-feed row); hidden when the API isn't there or returns none */
  suggested: (limit = 12) => get<SuggestedUsersResponse>("/users/suggested", { limit }),
}

// ── Onboarding ─────────────────────────────────────────────────────
export const onboarding = {
  /** Sign-up "People to follow" step, grouped by the interests just picked */
  suggestedFollows: () => get<SuggestedFollowsResponse>("/onboarding/suggested-follows"),
}

// ── Feed, posts, comments ──────────────────────────────────────────
export const feed = {
  /** `tab` needs the discovery release (older servers ignore it — detect with explore.interests()) */
  home: (page: Page & { tab?: FeedTab } = {}) => get<CursorPage<PostResponse>>("/feed/home", page),
  public: (page: Page = {}) => get<CursorPage<PostResponse>>("/feed/public", page),
}

// ── Explore (discovery release; 404 on older servers) ────────────────
export const explore = {
  feed: (page: Page & { interest?: number } = {}) => get<CursorPage<ExploreItem>>("/explore", page),
  interests: () => get<ExploreInterestResponse[]>("/explore/interests"),
}

export const posts = {
  create: (body: CreatePostRequest, idempotencyKey?: string) =>
    post<PostResponse>("/posts", body, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
  get: (id: ID) => get<PostResponse>(`/posts/${id}`),
  update: (id: ID, body: UpdatePostRequest) => patch<PostResponse>(`/posts/${id}`, body),
  remove: (id: ID) => del<void>(`/posts/${id}`),
  like: (id: ID, reaction: ReactionEmoji = "💜") => put<LikeResponse>(`/posts/${id}/like`, { reaction }),
  unlike: (id: ID) => del<LikeResponse>(`/posts/${id}/like`),
  likers: (id: ID, page: Page = {}) => get<CursorPage<UserSummaryResponse>>(`/posts/${id}/likes`, page),
  save: (id: ID) => put<SaveResponse>(`/posts/${id}/save`),
  unsave: (id: ID) => del<SaveResponse>(`/posts/${id}/save`),
  hide: (id: ID) => put<void>(`/posts/${id}/hide`),
  unhide: (id: ID) => del<void>(`/posts/${id}/hide`),
  share: (id: ID) => post<ShareResponse>(`/posts/${id}/shares`),
  vote: (id: ID, optionId: ID) => post<PollResponse>(`/posts/${id}/poll/votes`, { optionId }),
  /** `keepalive` for flushes on pagehide */
  recordViews: (postIds: ID[], opts?: { keepalive?: boolean }) => post<void>("/posts/views", { postIds }, opts),
  comments: (id: ID, page: Page = {}) => get<CursorPage<CommentResponse>>(`/posts/${id}/comments`, page),
  addComment: (id: ID, text: string, parentId?: ID) =>
    post<CommentResponse>(`/posts/${id}/comments`, { text, ...(parentId ? { parentId } : {}) }),
  // Comments (V10): owner pins one comment; owner reviews comments held back by hidden words
  pinComment: (id: ID, commentId: ID) => put<CommentResponse>(`/posts/${id}/pinned-comment`, { commentId }),
  unpinComment: (id: ID) => del<void>(`/posts/${id}/pinned-comment`),
  hiddenComments: (id: ID, page: Page = {}) => get<CursorPage<CommentResponse>>(`/posts/${id}/comments/hidden`, page),
}

export const comments = {
  replies: (id: ID, page: Page = {}) => get<CursorPage<CommentResponse>>(`/comments/${id}/replies`, page),
  like: (id: ID) => put<LikeResponse>(`/comments/${id}/like`),
  unlike: (id: ID) => del<LikeResponse>(`/comments/${id}/like`),
  remove: (id: ID) => del<void>(`/comments/${id}`),
  // Comments (V10)
  edit: (id: ID, text: string) => patch<CommentResponse>(`/comments/${id}`, { text }),
  approve: (id: ID) => post<CommentResponse>(`/comments/${id}/approve`),
}

// ── Reels (Clips) ──────────────────────────────────────────────────
export const reels = {
  feed: (tab: "for_you" | "following" = "for_you", page: Page = {}) =>
    get<CursorPage<ReelResponse>>("/reels/feed", { tab, ...page }),
  get: (id: ID) => get<ReelResponse>(`/reels/${id}`),
  create: (body: CreateReelRequest, idempotencyKey?: string) =>
    post<ReelResponse>("/reels", body, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
  remove: (id: ID) => del<void>(`/reels/${id}`),
  /** `keepalive` for flushes on pagehide */
  recordViews: (views: { reelId: ID; watchedMs: number }[], opts?: { keepalive?: boolean }) =>
    post<void>("/reels/views", { views }, opts),
  like: (id: ID, reaction: ReactionEmoji = "💜") => put<LikeResponse>(`/reels/${id}/like`, { reaction }),
  unlike: (id: ID) => del<LikeResponse>(`/reels/${id}/like`),
  save: (id: ID) => put<SaveResponse>(`/reels/${id}/save`),
  unsave: (id: ID) => del<SaveResponse>(`/reels/${id}/save`),
  share: (id: ID) => post<ShareResponse>(`/reels/${id}/shares`),
  comments: (id: ID, page: Page = {}) => get<CursorPage<CommentResponse>>(`/reels/${id}/comments`, page),
  addComment: (id: ID, text: string, parentId?: ID) =>
    post<CommentResponse>(`/reels/${id}/comments`, { text, ...(parentId ? { parentId } : {}) }),
  // Comments (V10)
  pinComment: (id: ID, commentId: ID) => put<CommentResponse>(`/reels/${id}/pinned-comment`, { commentId }),
  unpinComment: (id: ID) => del<void>(`/reels/${id}/pinned-comment`),
  hiddenComments: (id: ID, page: Page = {}) => get<CursorPage<CommentResponse>>(`/reels/${id}/comments/hidden`, page),
}

// ── Stories ────────────────────────────────────────────────────────
export const stories = {
  feed: () => get<StoryRingResponse[]>("/stories/feed"),
  create: (body: CreateStoryRequest, idempotencyKey?: string) =>
    post<StoryResponse>("/stories", body, idempotencyKey ? { headers: { "Idempotency-Key": idempotencyKey } } : {}),
  get: (id: ID) => get<StoryResponse>(`/stories/${id}`),
  remove: (id: ID) => del<void>(`/stories/${id}`),
  markSeen: (id: ID) => post<void>(`/stories/${id}/views`),
  viewers: (id: ID, page: Page = {}) => get<CursorPage<UserSummaryResponse>>(`/stories/${id}/viewers`, page),
  reply: (id: ID, text: string) => post<MessageResponse>(`/stories/${id}/replies`, { text }),
  answerSticker: (id: ID, stickerId: ID, answer: { text?: string; value?: number }) =>
    post<MessageResponse>(`/stories/${id}/stickers/${stickerId}/responses`, answer),
  stickerAnswers: (id: ID, stickerId: ID, page: Page = {}) =>
    get<StickerAnswersResponse>(`/stories/${id}/stickers/${stickerId}/responses`, page),
  setReminder: (id: ID, stickerId: ID) => put<void>(`/stories/${id}/stickers/${stickerId}/reminder`),
  removeReminder: (id: ID, stickerId: ID) => del<void>(`/stories/${id}/stickers/${stickerId}/reminder`),
  /** Poll / quiz: option index (from 0); returns the sticker with counts */
  vote: (id: ID, stickerId: ID, option: number) =>
    post<StickerResponse>(`/stories/${id}/stickers/${stickerId}/votes`, { option }),
  /** Quick reaction (sent to the author as a DM with the story preview) */
  react: (id: ID, reaction: ReactionEmoji) => post<MessageResponse>(`/stories/${id}/reactions`, { reaction }),
  unreact: (id: ID) => del<void>(`/stories/${id}/reactions`),
  /** My expired stories (for highlights) */
  archive: (page: Page = {}) => get<CursorPage<StoryResponse>>("/me/stories/archive", page),
}

// ── Highlights (V10) ───────────────────────────────────────────────
export const highlights = {
  byUser: (userId: ID) => get<HighlightResponse[]>(`/users/${userId}/highlights`),
  get: (id: ID) => get<HighlightDetailResponse>(`/highlights/${id}`),
  create: (body: HighlightRequest) => post<HighlightResponse>("/me/highlights", body),
  update: (id: ID, body: HighlightRequest) => patch<HighlightResponse>(`/me/highlights/${id}`, body),
  remove: (id: ID) => del<void>(`/me/highlights/${id}`),
  addStory: (id: ID, storyId: ID) => put<void>(`/me/highlights/${id}/stories/${storyId}`),
  removeStory: (id: ID, storyId: ID) => del<void>(`/me/highlights/${id}/stories/${storyId}`),
}

// ── Messages ───────────────────────────────────────────────────────
export const conversations = {
  list: (folder: ConversationFolder = "inbox", page: Page & { q?: string } = {}) =>
    get<CursorPage<ConversationResponse>>("/conversations", { folder, ...page }),
  open: (userId: ID) => post<ConversationResponse>("/conversations", { userId }),
  get: (id: ID) => get<ConversationResponse>(`/conversations/${id}`),
  messages: (id: ID, page: Page = {}) => get<CursorPage<MessageResponse>>(`/conversations/${id}/messages`, page),
  send: (id: ID, body: SendMessageRequest) => post<MessageResponse>(`/conversations/${id}/messages`, body),
  markRead: (id: ID, lastReadMessageId?: ID) =>
    post<ReadReceiptResponse>(`/conversations/${id}/read`, lastReadMessageId ? { lastReadMessageId } : {}),
  accept: (id: ID) => post<void>(`/conversations/${id}/accept`),
  mute: (id: ID) => put<void>(`/conversations/${id}/mute`),
  unmute: (id: ID) => del<void>(`/conversations/${id}/mute`),
  media: (id: ID, page: Page = {}) => get<CursorPage<MessageResponse>>(`/conversations/${id}/media`, page),
  clear: (id: ID) => del<void>(`/conversations/${id}`),
  // Groups
  createGroup: (body: CreateGroupRequest) => post<ConversationResponse>("/conversations/groups", body),
  updateGroup: (id: ID, body: UpdateGroupRequest) => patch<ConversationResponse>(`/conversations/${id}`, body),
  members: (id: ID) => get<GroupMemberResponse[]>(`/conversations/${id}/members`),
  addMembers: (id: ID, userIds: ID[]) => post<GroupMemberResponse[]>(`/conversations/${id}/members`, { userIds }),
  removeMember: (id: ID, userId: ID) => del<void>(`/conversations/${id}/members/${userId}`),
  setRole: (id: ID, userId: ID, role: "admin" | "member") =>
    put<GroupMemberResponse[]>(`/conversations/${id}/members/${userId}/role`, { role }),
  leave: (id: ID) => post<void>(`/conversations/${id}/leave`),
  // Messaging (b909494)
  /** Number of conversations with unread messages (the nav badge) */
  unreadCount: () => get<CountResponse>("/conversations/unread-count"),
  pin: (id: ID) => put<void>(`/conversations/${id}/pin`),
  unpin: (id: ID) => del<void>(`/conversations/${id}/pin`),
  searchMessages: (id: ID, q: string, page: Page = {}) =>
    get<CursorPage<MessageResponse>>(`/conversations/${id}/messages/search`, { q, ...page }),
}

export const messages = {
  react: (id: ID, emoji: string) => put<MessageResponse>(`/messages/${id}/reaction`, { reaction: emoji }),
  unreact: (id: ID) => del<MessageResponse>(`/messages/${id}/reaction`),
  // Messaging (b909494)
  /** Search my messages across every conversation */
  search: (q: string, page: Page = {}) => get<CursorPage<MessageResponse>>("/messages/search", { q, ...page }),
  /** Within 15 minutes of sending */
  edit: (id: ID, text: string) => patch<MessageResponse>(`/messages/${id}`, { text }),
  /** "everyone" = unsend (own text / image / voice, within 1 hour); "me" = hide it just for me */
  remove: (id: ID, scope: "me" | "everyone") => del<void>(`/messages/${id}?for=${scope}`),
  /** Up to 5 conversations at once */
  forward: (id: ID, conversationIds: ID[]) => post<MessageResponse[]>(`/messages/${id}/forward`, { conversationIds }),
}

export const notes = {
  feed: () => get<NoteResponse[]>("/notes"),
}

// ── Notifications ──────────────────────────────────────────────────
export const notifications = {
  list: (page: Page = {}) => get<CursorPage<NotificationResponse>>("/notifications", page),
  unreadCount: () => get<UnreadCountResponse>("/notifications/unread-count"),
  markRead: (upToId?: ID) => post<void>("/notifications/read", upToId ? { upToId } : {}),
  /** Grouped (V10): same-target likes / reactions / comments within 24 h as one item with actors + actorCount */
  listGrouped: (page: Page = {}) =>
    get<CursorPage<GroupedNotificationResponse>>("/notifications", { ...page, grouped: true }),
}

// ── Search & discovery ─────────────────────────────────────────────
export type SearchType = "users" | "posts" | "reels" | "hashtags" | "places"
export type SearchResult = {
  users: UserSummaryResponse
  posts: PostResponse
  reels: ReelResponse
  hashtags: HashtagResponse
  places: PlaceResponse
}

export const search = <K extends SearchType>(q: string, type: K, page: Page = {}) =>
  get<CursorPage<SearchResult[K]>>("/search", { q, type, ...page })

export const hashtags = {
  trending: () => get<HashtagResponse[]>("/hashtags/trending"),
  search: (q?: string) => get<HashtagResponse[]>("/hashtags", { q }),
  posts: (tag: string, page: Page = {}) => get<CursorPage<PostResponse>>(`/hashtags/${enc(tag)}/posts`, page),
  reels: (tag: string, page: Page = {}) => get<CursorPage<ReelResponse>>(`/hashtags/${enc(tag)}/reels`, page),
  follow: (tag: string) => put<HashtagFollowResponse>(`/hashtags/${enc(tag)}/follow`),
  unfollow: (tag: string) => del<HashtagFollowResponse>(`/hashtags/${enc(tag)}/follow`),
}

export const places = {
  search: (q?: string) => get<PlaceResponse[]>("/places", { q }),
  popular: () => get<PlaceResponse[]>("/places/popular"),
  get: (id: ID) => get<PlaceDetailResponse>(`/places/${id}`),
  posts: (id: ID, page: Page = {}) => get<CursorPage<PostResponse>>(`/places/${id}/posts`, page),
  save: (id: ID) => put<{ saved: boolean }>(`/places/${id}/save`),
  unsave: (id: ID) => del<{ saved: boolean }>(`/places/${id}/save`),
}

export const sounds = {
  search: (q?: string) => get<SoundResponse[]>("/sounds", { q }),
  get: (id: ID) => get<SoundResponse>(`/sounds/${id}`),
  create: (body: { title: string; artistName?: string; audioMediaId: ID }) => post<SoundResponse>("/sounds", body),
  reels: (id: ID, page: Page = {}) => get<CursorPage<ReelResponse>>(`/sounds/${id}/reels`, page),
}

export const collections = {
  list: () => get<CollectionResponse[]>("/me/collections"),
  create: (name: string) => post<CollectionResponse>("/me/collections", { name }),
  rename: (id: ID, name: string) => patch<CollectionResponse>(`/me/collections/${id}`, { name }),
  remove: (id: ID) => del<void>(`/me/collections/${id}`),
  items: (id: ID, page: Page = {}) => get<CursorPage<SavedItemResponse>>(`/me/collections/${id}/items`, page),
  addItem: (id: ID, item: { postId?: ID; reelId?: ID }) => put<void>(`/me/collections/${id}/items`, item),
  removeItem: (id: ID, item: { postId?: ID; reelId?: ID }) =>
    del<void>(`/me/collections/${id}/items?${item.postId ? `postId=${item.postId}` : `reelId=${item.reelId}`}`),
}

// ── Events ─────────────────────────────────────────────────────────
export const events = {
  list: (filters: { from?: string; to?: string; placeId?: ID; category?: EventCategory } & Page = {}) =>
    get<CursorPage<EventResponse>>("/events", filters),
  get: (id: ID) => get<EventResponse>(`/events/${id}`),
  create: (body: EventRequest) => post<EventResponse>("/events", body),
  update: (id: ID, body: UpdateEventRequest) => patch<EventResponse>(`/events/${id}`, body),
  cancel: (id: ID) => del<void>(`/events/${id}`),
  rsvp: (id: ID, status: RsvpStatus) => put<EventResponse>(`/events/${id}/rsvp`, { status }),
  removeRsvp: (id: ID) => del<EventResponse>(`/events/${id}/rsvp`),
  attendees: (id: ID, status: RsvpStatus = "going", page: Page = {}) =>
    get<CursorPage<UserSummaryResponse>>(`/events/${id}/attendees`, { status, ...page }),
}

// ── Dating (Sneh) ──────────────────────────────────────────────────
export const dating = {
  eligibility: () => get<EligibilityResponse>("/dating/eligibility"),
  profile: () => get<DatingProfileResponse>("/dating/profile"),
  saveProfile: (body: DatingProfileRequest) => put<DatingProfileResponse>("/dating/profile", body),
  setPhotos: (mediaIds: ID[]) => put<DatingProfileResponse>("/dating/profile/photos", { mediaIds }),
  prompts: () => get<DatingPromptResponse[]>("/dating/prompts"),
  setPromptAnswers: (answers: { promptId: number; answer: string }[]) =>
    put<DatingProfileResponse>("/dating/profile/prompts", { answers }),
  setStatus: (status: "on" | "paused" | "off") => patch<DatingProfileResponse>("/dating/profile/status", { status }),
  preferences: () => get<DatingPreferencesResponse>("/dating/preferences"),
  savePreferences: (body: DatingPreferencesRequest) => put<DatingPreferencesResponse>("/dating/preferences", body),
  updateLocation: (lat: number, lng: number) => put<void>("/dating/location", { lat, lng }),
  discovery: (limit?: number) => get<DiscoveryResponse>("/dating/discovery", { limit }),
  like: (toUserId: ID) => post<DatingLikeResponse>("/dating/likes", { toUserId }),
  pass: (toUserId: ID) => post<void>("/dating/passes", { toUserId }),
  intro: (toUserId: ID, message: string, promptAnswerId?: ID) =>
    post<DatingLikeResponse>("/dating/intros", { toUserId, message, promptAnswerId }),
  receivedLikes: (page: Page = {}) => get<CursorPage<ReceivedLikeResponse>>("/dating/likes/received", page),
  receivedLikesCount: () => get<CountResponse>("/dating/likes/received/count"),
  receivedIntros: (page: Page = {}) => get<CursorPage<ReceivedLikeResponse>>("/dating/intros/received", page),
  matches: (page: Page = {}) => get<CursorPage<MatchResponse>>("/dating/matches", page),
  unmatch: (matchId: ID) => del<void>(`/dating/matches/${matchId}`),
}
export type { DatingCardResponse }

// ── Media uploads (see upload.ts for the 3-step flow) ──────────────
export const media = {
  uploadUrl: (body: UploadUrlRequest) => post<UploadUrlResponse>("/media/upload-url", body),
  complete: (id: ID) => post<MediaResponse>(`/media/${id}/complete`),
  get: (id: ID) => get<MediaResponse>(`/media/${id}`),
}

// ── Help, reports, admin ───────────────────────────────────────────
export const help = {
  articles: (topic?: HelpTopic) => get<HelpArticleResponse[]>("/help/articles", { topic }),
}

export const reports = {
  create: (body: CreateReportRequest) => post<ReportResponse>("/reports", body),
}

export const admin = {
  reports: (status: ReportStatus = "open", page: Page = {}) =>
    get<CursorPage<AdminReportResponse>>("/admin/reports", { status, ...page }),
  act: (reportId: ID, body: ModerationActionRequest) =>
    post<AdminReportResponse>(`/admin/reports/${reportId}/actions`, body),
  user: (userId: ID) => get<AdminUserResponse>(`/admin/users/${userId}`),
  // V9
  users: (filters: { q?: string; status?: AdminUserStatusFilter; verified?: boolean } & Page = {}) =>
    get<CursorPage<AdminUserRowResponse>>("/admin/users", {
      ...filters,
      verified: filters.verified === undefined ? undefined : String(filters.verified),
    }),
  actOnUser: (userId: ID, body: AdminUserActionRequest) =>
    post<AdminUserResponse>(`/admin/users/${userId}/actions`, body),
  actions: (page: Page = {}) => get<CursorPage<AdminActionResponse>>("/admin/actions", page),
  stats: () => get<AdminStatsResponse>("/admin/stats"),
}
