/**
 * Demo data for messages, notes and notifications, in the real API shapes (ported from mocks/legacy/social.ts).
 * Owner: Agent C.
 */
import type {
  ConversationResponse,
  GroupMemberResponse,
  MessageResponse,
  NoteResponse,
  NotificationResponse,
  UserSummaryResponse,
} from "@/types/api"

import { ago, ahead } from "../router"
import { photo, users } from "./users"

const me = users.me
const cid = (n: number) => `00000000-0000-4000-c000-${String(n).padStart(12, "0")}`
let mid = 0
const nextId = () => `00000000-0000-4000-d000-${String(++mid).padStart(12, "0")}`

export const CONV = {
  sophea: cid(1),
  kampot: cid(2),
  dara: cid(3),
  rithy: cid(4),
  chanthy: cid(5),
  design: cid(6),
  bopha: cid(7),
  req1: cid(8),
  req2: cid(9),
}

function msg(
  conversationId: string,
  sender: UserSummaryResponse,
  minutesAgo: number,
  data: Partial<MessageResponse>,
): MessageResponse {
  return {
    id: nextId(),
    conversationId,
    senderId: sender.id,
    sender,
    clientMessageId: null,
    type: "text",
    text: null,
    media: null,
    storyId: null,
    sharedPostId: null,
    sharedReelId: null,
    reactions: [],
    createdAt: ago(minutesAgo),
    ...data,
  }
}

const img = (name: string, width = 1080, height = 1350) => ({
  id: nextId(),
  kind: "image" as const,
  url: photo(name),
  width,
  height,
  durationMs: null,
})

/** Messages per conversation, OLDEST first (routes page them newest first). */
export const demoMessages: Record<string, MessageResponse[]> = {
  [CONV.sophea]: [
    msg(CONV.sophea, users.sophea, 600, { text: "Morning! Did you see the Koh Rong photos? 🏝️" }),
    msg(CONV.sophea, me, 594, { text: "YES. The tree house!!" }),
    msg(CONV.sophea, me, 592, { type: "image", media: img("kohrong-tree") }),
    msg(CONV.sophea, users.sophea, 581, {
      text: "We should go here next 👀",
      reactions: [{ userId: me.id, emoji: "😍" }],
    }),
    msg(CONV.sophea, me, 571, { text: "Yesss let’s plan it for Saturday" }),
    msg(CONV.sophea, users.sophea, 2, { text: "ញ៉ាំបាយហើយឬនៅ? 😄" }),
  ],
  [CONV.kampot]: [
    msg(CONV.kampot, users.malis, 1370, { type: "system", text: "created the group" }),
    msg(CONV.kampot, users.visal, 1368, { text: "Bus leaves 7am sharp from Sorya 🚌" }),
    msg(CONV.kampot, users.malis, 1360, { text: "ខ្ញុំយកនំបញ្ចុកទៅផង 😋" }),
    msg(CONV.kampot, users.dara, 590, { type: "image", media: img("waterfall-1") }),
    msg(CONV.kampot, me, 560, {
      text: "Booked 2 rooms by the river ✅",
      reactions: [{ userId: users.visal.id, emoji: "🙏" }],
    }),
    msg(CONV.kampot, users.visal, 18, { text: "bus leaves 7am sharp" }),
  ],
  [CONV.dara]: [
    msg(CONV.dara, users.dara, 75, { text: "Sunrise at Angkor was unreal 🌅" }),
    msg(CONV.dara, me, 60, { text: "haha the 4:30 alarm was worth it" }),
  ],
  [CONV.rithy]: [
    msg(CONV.rithy, users.rithy, 180, { type: "intro", text: "Your Kampot photos are lovely — pepper farm next? 🌶️" }),
  ],
  [CONV.chanthy]: [
    msg(CONV.chanthy, users.chanthy, 8640, { text: "Try the amok at this place 🍛" }),
    msg(CONV.chanthy, users.chanthy, 8638, { type: "image", media: img("amok") }),
  ],
  [CONV.design]: [
    msg(CONV.design, users.nary, 10080, { type: "system", text: "created the group" }),
    msg(CONV.design, users.nary, 10000, { text: "slides are in the drive" }),
  ],
  [CONV.bopha]: [
    msg(CONV.bopha, users.bopha, 11520, {
      type: "voice",
      media: { id: nextId(), kind: "audio", url: null, width: null, height: null, durationMs: 42_000 },
    }),
  ],
  [CONV.req1]: [msg(CONV.req1, users.sokha, 420, { text: "Hi! Saw your Angkor post — where did you stay?" })],
  [CONV.req2]: [msg(CONV.req2, users.nary, 1440, { text: "Hey, we met at the design meetup 👋" })],
}

function conv(
  id: string,
  data: Partial<ConversationResponse> & Pick<ConversationResponse, "type">,
): ConversationResponse {
  const msgs = demoMessages[id] ?? []
  const last = msgs[msgs.length - 1] ?? null
  return {
    id,
    otherUser: null,
    otherUserOnline: false,
    title: null,
    avatarUrl: null,
    memberCount: 2,
    myRole: null,
    lastMessage: last,
    unreadCount: 0,
    isRequest: false,
    muted: false,
    matchId: null,
    lastMessageAt: last?.createdAt ?? null,
    createdAt: ago(20_000),
    ...data,
  }
}

export const demoConversations: ConversationResponse[] = [
  conv(CONV.sophea, { type: "regular", otherUser: users.sophea, otherUserOnline: true, unreadCount: 1 }),
  conv(CONV.kampot, {
    type: "group",
    title: "Kampot trip 🏝️",
    avatarUrl: photo("kampot-boats"),
    memberCount: 5,
    myRole: "admin",
    unreadCount: 3,
  }),
  conv(CONV.dara, { type: "regular", otherUser: users.dara, otherUserOnline: true }),
  conv(CONV.rithy, {
    type: "dating",
    otherUser: users.rithy,
    matchId: "00000000-0000-4000-e000-000000000001",
    unreadCount: 1,
  }),
  conv(CONV.chanthy, { type: "regular", otherUser: users.chanthy, muted: true }),
  conv(CONV.design, { type: "group", title: "Design crew PP", memberCount: 4, myRole: "member" }),
  conv(CONV.bopha, { type: "regular", otherUser: users.bopha }),
  conv(CONV.req1, { type: "regular", otherUser: users.sokha, isRequest: true, unreadCount: 1 }),
  conv(CONV.req2, { type: "regular", otherUser: users.nary, isRequest: true, unreadCount: 1 }),
]

const member = (user: UserSummaryResponse, role: GroupMemberResponse["role"], minutes = 1400, isRequest = false) => ({
  user,
  role,
  isRequest,
  joinedAt: ago(minutes),
})

export const demoMembers: Record<string, GroupMemberResponse[]> = {
  [CONV.kampot]: [
    member(users.malis, "owner"),
    member(me, "admin"),
    member(users.visal, "admin"),
    member(users.dara, "member"),
    member(users.chanthy, "member", 600, true),
  ],
  [CONV.design]: [
    member(users.nary, "owner"),
    member(me, "member"),
    member(users.bopha, "member"),
    member(users.malis, "member"),
  ],
}

export const demoNotes: NoteResponse[] = [
  {
    user: users.visal,
    text: "Kampot this weekend 🛵 who’s in? Leaving Saturday 7am from Sorya",
    isMine: false,
    createdAt: ago(90),
    expiresAt: ahead(1350),
  },
  { user: users.malis, text: "need coffee asap ☕", isMine: false, createdAt: ago(200), expiresAt: ahead(1240) },
  {
    user: users.sophea,
    text: "ទៅផ្សាររាត្រីទេ? យប់នេះមានតន្ត្រីផ្ទាល់ 🎶",
    isMine: false,
    createdAt: ago(320),
    expiresAt: ahead(1120),
  },
  { user: users.bopha, text: "new song drops friday 🎤", isMine: false, createdAt: ago(600), expiresAt: ahead(840) },
]

const notif = (
  minutesAgo: number,
  type: NotificationResponse["type"],
  actor: UserSummaryResponse | null,
  targetType: NotificationResponse["targetType"],
  targetId: string | null,
  read = false,
): NotificationResponse => ({ id: nextId(), type, actor, targetType, targetId, read, createdAt: ago(minutesAgo) })

export const demoNotifications: NotificationResponse[] = [
  notif(5, "post_like", users.sokha, "post", "00000000-0000-4000-a000-000000000001"),
  notif(12, "comment", users.nary, "post", "00000000-0000-4000-a000-000000000001"),
  notif(60, "match", users.rithy, "conversation", CONV.rithy),
  notif(120, "follow", users.visal, "user", users.visal.id, true),
  notif(150, "follow_request", users.bopha, "user", users.bopha.id),
  notif(7200, "mention", users.dara, "post", "00000000-0000-4000-a000-000000000001", true),
  notif(8640, "event_reminder", null, "event", "00000000-0000-4000-b000-000000000001", true),
  notif(9000, "reel_like", users.chanthy, "reel", "00000000-0000-4000-a100-000000000001", true),
]

/** People with a pending follow request to me (used by the follow-request demo state) */
export const demoFollowRequests: UserSummaryResponse[] = [users.bopha]

export { me as demoChatMe, nextId as demoMessageId }
