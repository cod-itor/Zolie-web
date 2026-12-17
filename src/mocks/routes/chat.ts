/** Demo routes. Owner: Agent C — conversations, messages, groups, notes, notifications. Real paths (relative to /api/v1), real response shapes. */
import type {
  ConversationResponse,
  GroupMemberResponse,
  MessageResponse,
  NoteResponse,
  NotificationResponse,
  ReadReceiptResponse,
} from "@/types/api"

import {
  demoChatMe as me,
  demoConversations,
  demoMembers,
  demoMessageId,
  demoMessages,
  demoNotes,
  demoNotifications,
} from "../data/chat"
import { userById } from "../data/users"
import { fail, paginate, route, type MockRoute } from "../router"

let conversations: ConversationResponse[] = structuredClone(demoConversations)
const messages: Record<string, MessageResponse[]> = structuredClone(demoMessages)
const members: Record<string, GroupMemberResponse[]> = structuredClone(demoMembers)
let notes: NoteResponse[] = structuredClone(demoNotes)
let notifications: NotificationResponse[] = structuredClone(demoNotifications)

const now = () => new Date().toISOString()
const sortTime = (c: ConversationResponse) => Date.parse(c.lastMessageAt ?? c.createdAt)

function findConv(id: string) {
  return conversations.find((c) => c.id === id) ?? fail(404, "NOT_FOUND", "This conversation doesn’t exist.")
}
function findMessage(id: string) {
  for (const list of Object.values(messages)) {
    const m = list.find((x) => x.id === id)
    if (m) return m
  }
  return fail(404, "NOT_FOUND", "This message doesn’t exist.")
}
const save = (c: ConversationResponse) => {
  conversations = conversations.map((x) => (x.id === c.id ? c : x))
  return c
}

function inFolder(c: ConversationResponse, folder: string) {
  switch (folder) {
    case "requests":
      return c.isRequest
    case "dating":
      return c.type === "dating"
    case "unread":
      return !c.isRequest && c.unreadCount > 0
    default:
      return !c.isRequest && c.type !== "dating"
  }
}

function titleOf(c: ConversationResponse) {
  return (c.title ?? c.otherUser?.displayName ?? "") + " " + (c.otherUser?.username ?? "")
}

function addMessage(c: ConversationResponse, m: MessageResponse) {
  ;(messages[c.id] ??= []).push(m)
  save({ ...c, lastMessage: m, lastMessageAt: m.createdAt })
  return m
}

function system(c: ConversationResponse, text: string) {
  addMessage(c, {
    id: demoMessageId(),
    conversationId: c.id,
    senderId: me.id,
    sender: me,
    clientMessageId: null,
    type: "system",
    text,
    media: null,
    storyId: null,
    sharedPostId: null,
    sharedReelId: null,
    reactions: [],
    createdAt: now(),
  })
}

export const routes: MockRoute[] = [
  // ── Conversations ────────────────────────────────────────────────
  route("GET", "/conversations", ({ query }) => {
    const folder = query.get("folder") ?? "inbox"
    const q = query.get("q")?.toLowerCase().trim()
    const all = conversations
      .filter((c) => inFolder(c, folder))
      .filter((c) => !q || titleOf(c).toLowerCase().includes(q))
      .sort((a, b) => sortTime(b) - sortTime(a))
    return paginate(all, query)
  }),
  route("POST", "/conversations", ({ body }) => {
    const other = userById(body?.userId) ?? fail(404, "NOT_FOUND", "This person doesn’t exist.")
    const existing = conversations.find((c) => c.type === "regular" && c.otherUser?.id === other.id)
    if (existing) return existing
    const c: ConversationResponse = {
      id: crypto.randomUUID(),
      type: "regular",
      otherUser: other,
      otherUserOnline: false,
      title: null,
      avatarUrl: null,
      memberCount: 2,
      myRole: null,
      lastMessage: null,
      unreadCount: 0,
      isRequest: false,
      muted: false,
      matchId: null,
      lastMessageAt: null,
      createdAt: now(),
    }
    conversations.push(c)
    messages[c.id] = []
    return c
  }),
  route("POST", "/conversations/groups", ({ body }) => {
    if (!body?.title?.trim()) fail(400, "VALIDATION_FAILED", "title is required")
    const ids: string[] = body.memberIds ?? []
    if (!ids.length) fail(422, "RULE_VIOLATION", "Add at least one other person.")
    const c: ConversationResponse = {
      id: crypto.randomUUID(),
      type: "group",
      otherUser: null,
      otherUserOnline: false,
      title: body.title.trim(),
      avatarUrl: null,
      memberCount: ids.length + 1,
      myRole: "owner",
      lastMessage: null,
      unreadCount: 0,
      isRequest: false,
      muted: false,
      matchId: null,
      lastMessageAt: null,
      createdAt: now(),
    }
    conversations.push(c)
    members[c.id] = [
      { user: me, role: "owner", isRequest: false, joinedAt: now() },
      ...ids.flatMap((id) => {
        const u = userById(id)
        return u ? [{ user: u, role: "member" as const, isRequest: false, joinedAt: now() }] : []
      }),
    ]
    system(c, "created the group")
    return findConv(c.id)
  }),
  route("GET", "/conversations/:id", ({ params }) => findConv(params.id)),
  route("PATCH", "/conversations/:id", ({ params, body }) => {
    const c = findConv(params.id)
    if (c.type !== "group") fail(404, "NOT_FOUND", "Not a group.")
    if (c.myRole === "member") fail(403, "FORBIDDEN", "Only admins can change the group.")
    let next = c
    if (body?.title && body.title.trim() !== c.title) {
      next = save({ ...c, title: body.title.trim() })
      system(next, `renamed the group to ${body.title.trim()}`)
    }
    if (body?.avatarMediaId) save({ ...findConv(c.id), avatarUrl: null })
    return findConv(c.id)
  }),
  route("DELETE", "/conversations/:id", ({ params }) => {
    findConv(params.id)
    messages[params.id] = []
    conversations = conversations.filter((c) => c.id !== params.id)
  }),
  route("GET", "/conversations/:id/messages", ({ params, query }) => {
    findConv(params.id)
    const newestFirst = [...(messages[params.id] ?? [])].reverse()
    return paginate(newestFirst, query, 30)
  }),
  route("POST", "/conversations/:id/messages", ({ params, body }) => {
    const c = findConv(params.id)
    const dup = body?.clientMessageId && messages[c.id]?.find((m) => m.clientMessageId === body.clientMessageId)
    if (dup) return dup
    if (body?.type === "text" && !body.text?.trim()) fail(400, "VALIDATION_FAILED", "text is required")
    const m: MessageResponse = {
      id: demoMessageId(),
      conversationId: c.id,
      senderId: me.id,
      sender: me,
      clientMessageId: body?.clientMessageId ?? null,
      type: body?.type ?? "text",
      text: body?.text ?? null,
      // Demo uploads have no server URL; the bubble keeps showing the local preview until reload
      media: body?.mediaId
        ? {
            id: body.mediaId,
            kind: body.type === "voice" ? "audio" : "image",
            url: null,
            width: null,
            height: null,
            durationMs: null,
          }
        : null,
      storyId: null,
      sharedPostId: body?.sharedPostId ?? null,
      sharedReelId: body?.sharedReelId ?? null,
      reactions: [],
      createdAt: now(),
    }
    addMessage({ ...c, isRequest: false }, m)
    return m
  }),
  route("POST", "/conversations/:id/read", ({ params }): ReadReceiptResponse => {
    save({ ...findConv(params.id), unreadCount: 0 })
    return { conversationId: params.id, readerId: me.id, readUpTo: now() }
  }),
  route("POST", "/conversations/:id/accept", ({ params }) => void save({ ...findConv(params.id), isRequest: false })),
  route("PUT", "/conversations/:id/mute", ({ params }) => void save({ ...findConv(params.id), muted: true })),
  route("DELETE", "/conversations/:id/mute", ({ params }) => void save({ ...findConv(params.id), muted: false })),
  route("GET", "/conversations/:id/media", ({ params, query }) =>
    paginate(
      [...(messages[params.id] ?? [])].reverse().filter((m) => m.media),
      query,
    ),
  ),

  // ── Groups ───────────────────────────────────────────────────────
  route("GET", "/conversations/:id/members", ({ params }) => {
    findConv(params.id)
    return members[params.id] ?? fail(404, "NOT_FOUND", "Not a group.")
  }),
  route("POST", "/conversations/:id/members", ({ params, body }) => {
    const c = findConv(params.id)
    const list = (members[c.id] ??= [])
    const added = (body?.userIds ?? []).flatMap((id: string) => {
      const u = userById(id)
      return u && !list.some((m) => m.user.id === id) ? [u] : []
    })
    for (const u of added) list.push({ user: u, role: "member", isRequest: false, joinedAt: now() })
    save({ ...c, memberCount: list.length })
    if (added.length)
      system(findConv(c.id), `added ${added.map((u: { username: string }) => "@" + u.username).join(", ")}`)
    return list
  }),
  route("DELETE", "/conversations/:id/members/:userId", ({ params }) => {
    const c = findConv(params.id)
    const list = members[c.id] ?? []
    const gone = list.find((m) => m.user.id === params.userId) ?? fail(404, "NOT_FOUND", "Not a member.")
    if (gone.role === "owner") fail(403, "FORBIDDEN", "You can’t remove the owner.")
    members[c.id] = list.filter((m) => m !== gone)
    save({ ...c, memberCount: members[c.id].length })
    system(findConv(c.id), `removed @${gone.user.username}`)
  }),
  route("PUT", "/conversations/:id/members/:userId/role", ({ params, body }) => {
    const c = findConv(params.id)
    if (c.myRole !== "owner") fail(403, "FORBIDDEN", "Only the owner can change roles.")
    members[c.id] = (members[c.id] ?? []).map((m) => (m.user.id === params.userId ? { ...m, role: body.role } : m))
    return members[c.id]
  }),
  route("POST", "/conversations/:id/leave", ({ params }) => {
    findConv(params.id)
    conversations = conversations.filter((c) => c.id !== params.id)
  }),

  // ── Reactions ────────────────────────────────────────────────────
  route("PUT", "/messages/:id/reaction", ({ params, body }) => {
    const m = findMessage(params.id)
    m.reactions = [...m.reactions.filter((r) => r.userId !== me.id), { userId: me.id, emoji: body.reaction }]
    return m
  }),
  route("DELETE", "/messages/:id/reaction", ({ params }) => {
    const m = findMessage(params.id)
    m.reactions = m.reactions.filter((r) => r.userId !== me.id)
    return m
  }),

  // ── Notes ────────────────────────────────────────────────────────
  route("GET", "/notes", () => notes),
  route("PUT", "/me/note", ({ body }) => {
    const text = String(body?.text ?? "").trim()
    if (!text) fail(400, "VALIDATION_FAILED", "text is required")
    if ([...text].length > 60) fail(422, "RULE_VIOLATION", "text must be at most 60 characters")
    const note: NoteResponse = {
      user: me,
      text,
      isMine: true,
      createdAt: now(),
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    }
    notes = [note, ...notes.filter((n) => !n.isMine)]
    return note
  }),
  route("DELETE", "/me/note", () => {
    notes = notes.filter((n) => !n.isMine)
  }),

  // ── Notifications ────────────────────────────────────────────────
  route("GET", "/notifications", ({ query }) =>
    paginate(
      query.get("grouped") === "true"
        ? notifications.map((n) => ({ ...n, actors: n.actor ? [n.actor] : [], actorCount: n.actor ? 1 : 0 }))
        : notifications,
      query,
    ),
  ),
  route("GET", "/notifications/unread-count", () => ({ unreadCount: notifications.filter((n) => !n.read).length })),
  route("POST", "/notifications/read", ({ body }) => {
    const upTo = body?.upToId
      ? Date.parse((notifications.find((n) => n.id === body.upToId) ?? fail(404, "NOT_FOUND", "Not found.")).createdAt)
      : Infinity
    notifications = notifications.map((n) => (Date.parse(n.createdAt) <= upTo ? { ...n, read: true } : n))
  }),
]
