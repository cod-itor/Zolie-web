/**
 * Pure helpers for the messages area (no React, no network) — easy to unit-test.
 * Message pages from the API are NEWEST FIRST; the thread renders them reversed.
 */
import type { Locale } from "@/lib/api/errors"
import { dayLabel as formatDayLabel } from "@/lib/format"
import type { Copy } from "@/lib/i18n/locale"
import type {
  ConversationFolder,
  ConversationResponse,
  CursorPage,
  MessageReactionEventResponse,
  MessageResponse,
} from "@/types/api"

/** Backend limits (ConversationServiceImpl.MAX_TEXT, NoteServiceImpl.MAX_TEXT, GroupChatServiceImpl) */
export const MAX_MESSAGE = 2000
/** First page size of a thread (same everywhere: thread, hover prefetch, reconnect resync) */
export const MESSAGE_PAGE = 30
export const MAX_NOTE = 60
export const MAX_GROUP_TITLE = 80
export const MAX_GROUP_MEMBERS = 50

/** Chat reactions offered in the picker (the backend accepts the seven Zolie emoji). */
export const CHAT_REACTIONS = ["💜", "😂", "😍", "😮", "🙏", "🔥", "👏"] as const

/** Link format another area can use to open (or create) a 1:1 chat: `/messages/new?user=<userId>` */
export const chatWithHref = (userId: string) => `/messages/new?user=${encodeURIComponent(userId)}`

// ── Conversations ──────────────────────────────────────────────────

export function conversationTitle(c: ConversationResponse): string {
  if (c.type === "group") return c.title?.trim() || "Group"
  return c.otherUser?.displayName ?? "Zolie user"
}

export function conversationAvatar(c: ConversationResponse): string | null {
  return c.type === "group" ? c.avatarUrl : (c.otherUser?.avatarUrl ?? null)
}

/** Which folders a conversation belongs to (mirrors ConversationRepository.findForUser). */
export function foldersFor(c: ConversationResponse): ConversationFolder[] {
  if (c.isRequest) return c.type === "dating" ? ["requests", "dating"] : ["requests"]
  const out: ConversationFolder[] = []
  if (c.type === "dating") out.push("dating")
  else out.push("inbox")
  if (c.unreadCount > 0 && c.type !== "dating") out.push("unread")
  return out
}

/** Sort time used by the API (lastMessageAt ?? createdAt) */
export const sortTime = (c: ConversationResponse) => Date.parse(c.lastMessageAt ?? c.createdAt)

/** Insert or replace a conversation and keep the list ordered newest first. */
/**
 * Insert or replace a conversation, newest first. `pinnedFirst` (the inbox) keeps pinned chats on top:
 * a pinned chat keeps its place among the pins (server order: pinned_at), a new pin goes first.
 */
export function upsertConversation(
  items: ConversationResponse[],
  c: ConversationResponse,
  { pinnedFirst = false }: { pinnedFirst?: boolean } = {},
): ConversationResponse[] {
  const idx = items.findIndex((x) => x.id === c.id)
  if (pinnedFirst && c.pinned) {
    if (idx >= 0 && items[idx].pinned) {
      const next = items.slice()
      next[idx] = c
      return next
    }
    return [c, ...items.filter((x) => x.id !== c.id)]
  }
  const rest = items.filter((x) => x.id !== c.id)
  const t = sortTime(c)
  const start = pinnedFirst ? rest.findIndex((x) => !x.pinned) : 0
  const from = start === -1 ? rest.length : start
  const at = rest.findIndex((x, i) => i >= from && sortTime(x) <= t)
  return at === -1 ? [...rest, c] : [...rest.slice(0, at), c, ...rest.slice(at)]
}

/** Effective read / delivered time of a participant: server readStates merged with live receipts */
export function participantTimes(
  c: ConversationResponse | undefined,
  userId: string,
  live: { read?: string; delivered?: string } | undefined,
) {
  const state = c?.readStates?.find((r) => r.userId === userId)
  const later = (a?: string | null, b?: string | null) =>
    !a ? (b ?? undefined) : !b ? a : Date.parse(a) >= Date.parse(b) ? a : b
  const read = later(state?.lastReadAt, live?.read)
  // Reading implies delivery
  const delivered = later(later(state?.deliveredAt, live?.delivered), read)
  return { read, delivered }
}

/** Tick state of one of my messages for a set of other participants */
export function tickFor(
  m: MessageResponse,
  others: { read?: string; delivered?: string }[],
): "sent" | "delivered" | "seen" {
  const t = Date.parse(m.createdAt)
  if (others.length && others.every((o) => o.read && Date.parse(o.read) >= t)) return "seen"
  if (others.length && others.every((o) => o.delivered && Date.parse(o.delivered) >= t)) return "delivered"
  return "sent"
}

/** Server limits (ConversationServiceImpl EDIT_WINDOW / UNSEND_WINDOW / UNSENDABLE) */
export const EDIT_WINDOW_MS = 15 * 60_000
export const UNSEND_WINDOW_MS = 60 * 60_000
export const canEdit = (m: MessageResponse, meId: string | undefined, now = Date.now()) =>
  m.senderId === meId && m.type === "text" && !m.removed && now - Date.parse(m.createdAt) < EDIT_WINDOW_MS
export const canUnsend = (m: MessageResponse, meId: string | undefined, now = Date.now()) =>
  m.senderId === meId &&
  !m.removed &&
  ["text", "image", "voice", "shared_post", "shared_reel"].includes(m.type) &&
  now - Date.parse(m.createdAt) < UNSEND_WINDOW_MS

export function removeConversation(items: ConversationResponse[], id: string) {
  return items.some((x) => x.id === id) ? items.filter((x) => x.id !== id) : items
}

/** Apply a new message to a conversation row (preview, time, unread count). */
export function withMessage(
  c: ConversationResponse,
  m: MessageResponse,
  { meId, open }: { meId: string | undefined; open: boolean },
): ConversationResponse {
  if (c.lastMessage?.id === m.id) return { ...c, lastMessage: m }
  if (c.lastMessage && Date.parse(c.lastMessage.createdAt) > Date.parse(m.createdAt)) return c
  const fromOther = m.senderId !== meId && m.type !== "system"
  return {
    ...c,
    lastMessage: m,
    lastMessageAt: m.createdAt,
    unreadCount: open ? 0 : fromOther ? c.unreadCount + 1 : c.unreadCount,
    // Replying to a request moves it to the inbox (ConversationServiceImpl.send sets INBOX)
    isRequest: m.senderId === meId ? false : c.isRequest,
  }
}

// ── Messages ───────────────────────────────────────────────────────

/** Insert a message into a newest-first list, deduped by id and by clientMessageId. */
export function upsertMessage(items: MessageResponse[], m: MessageResponse): MessageResponse[] {
  const idx = items.findIndex((x) => x.id === m.id || (!!m.clientMessageId && x.clientMessageId === m.clientMessageId))
  if (idx >= 0) {
    const next = items.slice()
    next[idx] = m
    return next
  }
  const t = Date.parse(m.createdAt)
  const at = items.findIndex((x) => Date.parse(x.createdAt) <= t)
  return at === -1 ? [...items, m] : [...items.slice(0, at), m, ...items.slice(at)]
}

export function applyReaction(m: MessageResponse, userId: string, emoji: string | null): MessageResponse {
  const reactions = m.reactions.filter((r) => r.userId !== userId)
  if (emoji) reactions.push({ userId, emoji })
  return { ...m, reactions }
}

export function applyReactionEvent(items: MessageResponse[], e: MessageReactionEventResponse) {
  return items.map((m) => (m.id === e.messageId ? applyReaction(m, e.userId, e.emoji) : m))
}

/** Grouped reactions for display: [{emoji, count, mine}] most used first. */
export function groupReactions(m: MessageResponse, meId: string | undefined) {
  const map = new Map<string, { emoji: string; count: number; mine: boolean }>()
  for (const r of m.reactions) {
    const g = map.get(r.emoji) ?? { emoji: r.emoji, count: 0, mine: false }
    g.count++
    if (r.userId === meId) g.mine = true
    map.set(r.emoji, g)
  }
  return [...map.values()].sort((a, b) => b.count - a.count)
}

/** Short preview of a message for the inbox row (the API sends only type + text). */
export function previewText(m: MessageResponse | null, meId: string | undefined, isGroup: boolean): Copy {
  if (!m) return { en: "Say hi 👋", km: "និយាយសួស្តី 👋" }
  const mine = m.senderId === meId
  if (m.removed) {
    return mine ? { en: "You unsent a message", km: "អ្នកបានដកសារមួយ" } : { en: "Message unsent", km: "សារត្រូវបានដក" }
  }
  const other = isGroup && m.sender ? firstName(m.sender.displayName) : null
  const who: Copy | null = mine ? { en: "You: ", km: "អ្នក៖ " } : other ? { en: `${other}: `, km: `${other}៖ ` } : null
  const prefix = (c: Copy): Copy => (who ? { en: who.en + c.en, km: who.km + c.km } : c)
  switch (m.type) {
    case "text":
    case "intro":
      return prefix({ en: m.text ?? "", km: m.text ?? "" })
    case "image":
      return prefix({ en: "Sent a photo", km: "បានផ្ញើរូបថត" })
    case "voice":
      return prefix({ en: "Voice message", km: "សារជាសំឡេង" })
    case "shared_post":
      return prefix({ en: "Shared a post", km: "បានចែករំលែកការបង្ហោះ" })
    case "shared_reel":
      return prefix({ en: "Shared a clip", km: "បានចែករំលែកក្លីប" })
    case "story_reply":
      return prefix({ en: `Replied to a story: ${m.text ?? ""}`, km: `បានឆ្លើយតបរឿង៖ ${m.text ?? ""}` })
    case "system":
      return systemText(m, meId)
  }
}

export const firstName = (name: string) => name.split(" ")[0] || name

/** System messages are stored in English ("created the group", "renamed the group to X", "added @a, @b"). */
export function systemText(m: MessageResponse, meId: string | undefined): Copy {
  const who =
    m.senderId === meId
      ? { en: "You", km: "អ្នក" }
      : { en: m.sender?.displayName ?? "Someone", km: m.sender?.displayName ?? "នរណាម្នាក់" }
  const text = m.text ?? ""
  const renamed = /^renamed the group to (.+)$/.exec(text)
  const added = /^added (.+)$/.exec(text)
  const removed = /^removed (.+)$/.exec(text)
  if (text === "created the group") return { en: `${who.en} created the group`, km: `${who.km} បានបង្កើតក្រុម` }
  if (text === "left the group") return { en: `${who.en} left the group`, km: `${who.km} បានចាកចេញពីក្រុម` }
  if (renamed)
    return { en: `${who.en} renamed the group to ${renamed[1]}`, km: `${who.km} បានប្តូរឈ្មោះក្រុមទៅ ${renamed[1]}` }
  if (added) return { en: `${who.en} added ${added[1]}`, km: `${who.km} បានបន្ថែម ${added[1]}` }
  if (removed) return { en: `${who.en} removed ${removed[1]}`, km: `${who.km} បានដក ${removed[1]}` }
  return { en: `${who.en} ${text}`, km: `${who.km} ${text}` }
}

/** Calendar day in Cambodia time (same clock as src/lib/format), e.g. "2026-12-17" */
export function dayKey(iso: string) {
  return new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10)
}

/** Day separator: "Today" / "Yesterday", else the shared localized "Sat 19 Dec" / "សៅរ៍ ១៩ ធ្នូ". */
export function dayLabel(iso: string, locale: Locale, now = Date.now()): string {
  const day = dayKey(iso)
  if (day === dayKey(new Date(now).toISOString())) return locale === "km" ? "ថ្ងៃនេះ" : "Today"
  if (day === dayKey(new Date(now - 86_400_000).toISOString())) return locale === "km" ? "ម្សិលមិញ" : "Yesterday"
  return formatDayLabel(iso, locale)
}

/** Two messages are in the same visual group (same sender, < 5 min apart). */
export function sameRun(a: MessageResponse | undefined, b: MessageResponse | undefined) {
  if (!a || !b || a.type === "system" || b.type === "system") return false
  return a.senderId === b.senderId && Math.abs(Date.parse(a.createdAt) - Date.parse(b.createdAt)) < 5 * 60_000
}

/** The newest message of mine that `readUpTo` covers — where "Seen" goes. */
export function lastSeenMessageId(
  newestFirst: MessageResponse[],
  meId: string | undefined,
  readUpTo: string | undefined,
): string | null {
  if (!readUpTo) return null
  const t = Date.parse(readUpTo)
  const m = newestFirst.find((x) => x.senderId === meId && x.type !== "system" && Date.parse(x.createdAt) <= t)
  return m?.id ?? null
}

// ── Cursor-page cache edits (useSWRInfinite data) ──────────────────

/** Apply an edit to the flattened items of cached pages, keeping page sizes (same as useCursorList.update). */
export function editPages<T>(pages: CursorPage<T>[] | undefined, fn: (items: T[]) => T[]) {
  if (!pages) return pages
  const flat = fn(pages.flatMap((p) => p.items))
  let offset = 0
  return pages.map((p, i) => {
    const n = i === pages.length - 1 ? flat.length - offset : p.items.length
    const slice = flat.slice(offset, offset + n)
    offset += n
    return { ...p, items: slice }
  })
}
