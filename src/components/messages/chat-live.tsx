"use client"

/**
 * Live chat: STOMP events → SWR cache (no refetch of whole lists).
 *
 *   <ChatLive />   mount once (messages layout; safe to also mount app-wide — only one instance acts)
 *
 * Also the shared write paths used by the screens: send (optimistic, clientMessageId-deduped),
 * mark read (STOMP with REST fallback) and conversation patches across every inbox folder.
 */
import { useEffect, useRef } from "react"
import { unstable_serialize as serialize, useSWRConfig, type Cache, type ScopedMutator } from "swr"
import { unstable_serialize } from "swr/infinite"
import { toast } from "sonner"

import { api } from "@/lib/api"
import { ApiError, errorMessage, hasCode, type Locale } from "@/lib/api/errors"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime, useRealtimeClient } from "@/lib/realtime/realtime"
import { waitForMedia, uploadMedia } from "@/lib/api/upload"
import type {
  ConversationFolder,
  ConversationResponse,
  CursorPage,
  DeliveryReceiptResponse,
  MessageRemovedEvent,
  MessageResponse,
  MessageUpdatedEvent,
  PresenceEventResponse,
  ReadReceiptResponse,
} from "@/types/api"

import {
  applyReactionEvent,
  editPages,
  foldersFor,
  removeConversation,
  upsertConversation,
  upsertMessage,
  withMessage,
  MESSAGE_PAGE,
} from "./chat-utils"
import {
  isGone,
  markGone,
  openThreads,
  pending,
  setReceipt,
  setTyping,
  type PendingMessage,
  setDelivered,
} from "./chat-store"

export const FOLDERS: ConversationFolder[] = ["inbox", "unread", "requests", "dating"]

/** Cache key of the first page of a useCursorList(base, …) — same shape as hooks.ts getKey(0). */
export const infKey = (base: readonly unknown[]) => unstable_serialize(() => [...base, "page", null])
/** Area-private keys */
export const chatKeys = {
  members: (id: string) => ["chat-members", id] as const,
  media: (id: string) => ["chat-media", id] as const,
}

export interface Ctx {
  mutate: ScopedMutator
  cache: Cache
  meId: string | undefined
}

function cachedPages<T>(cache: Cache, base: readonly unknown[]) {
  return cache.get(infKey(base))?.data as CursorPage<T>[] | undefined
}

/** Find a conversation anywhere in the cache (single key or any folder list). */
export function findConversation(cache: Cache, id: string): ConversationResponse | undefined {
  const single = cache.get(serialize(keys.conversation(id)))?.data as ConversationResponse | undefined
  if (single) return single
  for (const f of FOLDERS) {
    const hit = cachedPages<ConversationResponse>(cache, keys.conversations(f))
      ?.flatMap((p) => p.items)
      .find((c) => c.id === id)
    if (hit) return hit
  }
  return undefined
}

/** Put a conversation into the folders it belongs to (moved into order) and out of the others. */
export function distributeConversation({ mutate, cache }: Pick<Ctx, "mutate" | "cache">, c: ConversationResponse) {
  const belongs = foldersFor(c)
  for (const f of FOLDERS) {
    const base = keys.conversations(f)
    if (!cachedPages(cache, base)) continue
    void mutate(
      infKey(base),
      (pages?: CursorPage<ConversationResponse>[]) =>
        editPages(pages, (items) =>
          belongs.includes(f)
            ? upsertConversation(items, c, { pinnedFirst: f === "inbox" })
            : removeConversation(items, c.id),
        ),
      { revalidate: false },
    )
  }
  if (cache.get(serialize(keys.conversation(c.id)))?.data) {
    void mutate(keys.conversation(c.id), c, { revalidate: false })
  }
}

export function dropConversation({ mutate, cache }: Pick<Ctx, "mutate" | "cache">, id: string) {
  for (const f of FOLDERS) {
    const base = keys.conversations(f)
    if (!cachedPages(cache, base)) continue
    void mutate(
      infKey(base),
      (pages?: CursorPage<ConversationResponse>[]) => editPages(pages, (items) => removeConversation(items, id)),
      { revalidate: false },
    )
  }
}

/** Patch one conversation everywhere it is cached. */
export function patchConversation(
  ctx: Pick<Ctx, "mutate" | "cache">,
  id: string,
  fn: (c: ConversationResponse) => ConversationResponse,
) {
  const cur = findConversation(ctx.cache, id)
  if (cur) distributeConversation(ctx, fn(cur))
}

/** A message arrived (STOMP push, or our own REST send returned) */
export async function applyMessage(ctx: Ctx, m: MessageResponse) {
  const { mutate, cache, meId } = ctx
  if (m.clientMessageId) pending.remove(m.clientMessageId)
  setTyping(m.conversationId, m.senderId, false)

  if (cachedPages(cache, keys.messages(m.conversationId))) {
    void mutate(
      infKey(keys.messages(m.conversationId)),
      (pages?: CursorPage<MessageResponse>[]) => editPages(pages, (items) => upsertMessage(items, m)),
      { revalidate: false },
    )
  }

  const open = openThreads.has(m.conversationId)
  const cur = findConversation(cache, m.conversationId)
  if (cur) {
    const next = withMessage(cur, m, { meId, open })
    distributeConversation(ctx, next)
    if (cur.unreadCount === 0 && next.unreadCount > 0 && !next.isRequest) bumpNavBadge(ctx, +1)
    return
  }
  // Unknown conversation (new chat, request, group we were just added to): fetch the row once
  const fresh = await fetchConversationOnce(m.conversationId)
  if (!fresh) return
  distributeConversation(ctx, open ? { ...fresh, unreadCount: 0 } : fresh)
}

/** 403 / 404 on a conversation = it's gone (match ended, removed, blocked) — never an error to show. */
export const isGoneError = (e: unknown) => hasCode(e, "FORBIDDEN", "NOT_FOUND")

/** Drop a conversation from every cache quietly and never fetch it again (no request is sent). */
export function forgetConversation({ mutate, cache }: Pick<Ctx, "mutate" | "cache">, id: string) {
  markGone(id)
  dropConversation({ mutate, cache }, id)
  void mutate(keys.conversation(id), undefined, { revalidate: false })
}

/** One GET /conversations/{id} in flight per conversation, however many events ask for it. */
const inFlight = new Map<string, Promise<ConversationResponse | null>>()
function fetchConversationOnce(id: string) {
  if (isGone(id)) return Promise.resolve(null)
  let p = inFlight.get(id)
  if (!p) {
    p = api.conversations
      .get(id)
      .catch((e) => {
        if (isGoneError(e)) markGone(id)
        return null
      })
      .finally(() => inFlight.delete(id))
    inFlight.set(id, p)
  }
  return p
}

/** conversations events: refetch that one row at most once per ~1 s burst (debounced). */
const refreshTimers = new Map<string, ReturnType<typeof setTimeout>>()
function refreshConversation(ctx: Ctx, id: string) {
  clearTimeout(refreshTimers.get(id))
  refreshTimers.set(
    id,
    setTimeout(async () => {
      refreshTimers.delete(id)
      const fresh = await fetchConversationOnce(id)
      // Gone → drop quietly; a network error just leaves the cached row as it is
      if (!fresh) return isGone(id) ? forgetConversation(ctx, id) : undefined
      distributeConversation(ctx, fresh)
      void ctx.mutate(keys.conversation(id), fresh, { revalidate: false })
    }, 1_000),
  )
}

/** Adjust the coordinator's nav badge ({count, more}) locally — no refetch. */
export function bumpNavBadge({ mutate }: Pick<Ctx, "mutate">, delta: number) {
  void mutate<{ count: number; more: boolean }>(
    NAV_UNREAD_KEY,
    (b) => (b ? { ...b, count: Math.max(0, b.count + delta) } : b),
    { revalidate: false },
  )
}

/** Mark a conversation read up to `lastReadMessageId`: STOMP when connected, REST otherwise. */
export function markConversationRead(
  ctx: Pick<Ctx, "mutate" | "cache">,
  conversationId: string,
  lastReadMessageId: string,
  publish: (destination: string, body: unknown) => boolean,
) {
  const before = findConversation(ctx.cache, conversationId)
  // Only an actual >0 → 0 change touches the badge, and only locally (no refetch)
  if (before && before.unreadCount > 0 && !before.isRequest) bumpNavBadge(ctx, -1)
  // Already 0 (the open thread never counts up): skip the cache write — it re-rendered every list
  if (!before || before.unreadCount > 0) patchConversation(ctx, conversationId, (c) => ({ ...c, unreadCount: 0 }))
  if (!publish(`/app/conversations/${conversationId}/read`, { lastReadMessageId })) {
    void api.conversations.markRead(conversationId, lastReadMessageId).catch(() => {})
  }
}

/** Nav badge key owned by the coordinator (first page of folder=unread) */
export const NAV_UNREAD_KEY = ["conversations-unread-count"] as const

/** Send (or retry) an optimistic message. Same clientMessageId on retry → never a duplicate. */
export async function sendPending(ctx: Ctx, p: PendingMessage, failText: string, locale: Locale = "en") {
  pending.update(p.clientMessageId, { status: "sending" })
  try {
    let mediaId = p.mediaId
    if (!mediaId && p.file) {
      const up = await uploadMedia(p.file, "chat", {
        onProgress: (f) => pending.update(p.clientMessageId, { progress: f }),
      })
      mediaId = up.mediaId
      if (up.media.status !== "ready" && up.media.status !== "failed") await waitForMedia(mediaId)
      pending.update(p.clientMessageId, { mediaId })
    }
    const sent = await api.conversations.send(p.conversationId, {
      clientMessageId: p.clientMessageId,
      type: p.type,
      ...(p.text ? { text: p.text } : {}),
      ...(mediaId ? { mediaId } : {}),
      ...(p.replyTo ? { replyToMessageId: p.replyTo.id } : {}),
    })
    await applyMessage(ctx, sent)
  } catch (e) {
    pending.update(p.clientMessageId, { status: "failed" })
    toast.error(failText, { description: errorMessage(e, locale) })
  }
}

/** Conversation ids we hold anything for: open threads + every cached folder row */
function knownConversationIds(cache: Cache) {
  const ids = new Set(openThreads)
  for (const f of FOLDERS)
    cachedPages<ConversationResponse>(cache, keys.conversations(f))?.forEach((p) =>
      p.items.forEach((c) => ids.add(c.id)),
    )
  return [...ids]
}

/**
 * After a reconnect: for every thread with cached messages, fetch the newest page and merge it
 * (dedupe by id + clientMessageId; confirms pending sends). If more than a page was missed, the
 * cache restarts from that page so there's never a hole. Then the inbox, unread folder and badge refresh once.
 */
export async function resyncAfterReconnect(ctx: Ctx) {
  const { mutate, cache } = ctx
  const ids = knownConversationIds(cache)
    .filter((id) => !isGone(id) && cachedPages(cache, keys.messages(id)))
    .slice(0, 12)
  await Promise.all(
    ids.map(async (id) => {
      try {
        const page = await api.conversations.messages(id, { limit: MESSAGE_PAGE })
        page.items.forEach((m) => m.clientMessageId && pending.remove(m.clientMessageId))
        void mutate(
          infKey(keys.messages(id)),
          (pages?: CursorPage<MessageResponse>[]) => {
            const known = pages?.[0]?.items[0]
            const overlaps = !known || !page.nextCursor || page.items.some((m) => m.id === known.id)
            if (!overlaps) return [page]
            return editPages(pages, (items) => page.items.reduce((acc, m) => upsertMessage(acc, m), items))
          },
          { revalidate: false },
        )
      } catch (e) {
        if (isGoneError(e)) forgetConversation(ctx, id)
      }
    }),
  )
  for (const f of ["inbox", "unread"] as const) {
    if (cachedPages(cache, keys.conversations(f))) void mutate(infKey(keys.conversations(f)))
  }
  void mutate(NAV_UNREAD_KEY)
}

function setPresence(
  { mutate, cache }: Pick<Ctx, "mutate" | "cache">,
  userId: string,
  online: boolean,
  lastActiveAt?: string | null,
) {
  const flip = (c: ConversationResponse) =>
    c.otherUser?.id === userId &&
    (c.otherUserOnline !== online || (lastActiveAt && c.otherUserLastActiveAt !== lastActiveAt))
      ? { ...c, otherUserOnline: online, otherUserLastActiveAt: lastActiveAt ?? c.otherUserLastActiveAt }
      : c
  for (const f of FOLDERS) {
    const pages = cachedPages<ConversationResponse>(cache, keys.conversations(f))
    if (!pages?.some((p) => p.items.some((c) => flip(c) !== c))) continue
    void mutate(
      infKey(keys.conversations(f)),
      (cur?: CursorPage<ConversationResponse>[]) => editPages(cur, (items) => items.map(flip)),
      {
        revalidate: false,
      },
    )
  }
  for (const id of knownConversationIds(cache)) {
    const single = cache.get(serialize(keys.conversation(id)))?.data as ConversationResponse | undefined
    if (single && flip(single) !== single) void mutate(keys.conversation(id), flip(single), { revalidate: false })
  }
}

/** Apply a change to one cached message (edited / unsent), and to the row's preview if it's the last one */
function patchMessage(
  ctx: Ctx,
  conversationId: string,
  messageId: string,
  fn: (m: MessageResponse) => MessageResponse | null,
) {
  const { mutate, cache } = ctx
  if (cachedPages(cache, keys.messages(conversationId))) {
    void mutate(
      infKey(keys.messages(conversationId)),
      (pages?: CursorPage<MessageResponse>[]) =>
        editPages(pages, (items) =>
          items.flatMap((m) => {
            if (m.id !== messageId) return [m]
            const next = fn(m)
            return next ? [next] : []
          }),
        ),
      { revalidate: false },
    )
  }
  patchConversation(ctx, conversationId, (c) => {
    if (c.lastMessage?.id !== messageId) return c
    const next = fn(c.lastMessage)
    return next ? { ...c, lastMessage: next } : c
  })
}

/** Unsent for everyone: keep the bubble as a ghost */
export const asRemoved = (m: MessageResponse): MessageResponse => ({
  ...m,
  removed: true,
  text: null,
  media: null,
  sharedPostId: null,
  sharedReelId: null,
  linkPreview: null,
  reactions: [],
})

/** Message edited / unsent / deleted for me — from STOMP or from my own request */
export function applyMessageChange(ctx: Ctx, e: MessageUpdatedEvent | MessageRemovedEvent) {
  if (e.event === "message_updated") {
    patchMessage(ctx, e.message.conversationId, e.message.id, () => e.message)
  } else if (e.forEveryone) {
    patchMessage(ctx, e.conversationId, e.messageId, asRemoved)
  } else {
    // Deleted just for me (my other sessions): gone from the list; the preview refreshes with the row
    patchMessage(ctx, e.conversationId, e.messageId, () => null)
    refreshConversation(ctx, e.conversationId)
  }
}

// ── The live handler ───────────────────────────────────────────────

const owners: symbol[] = []

export function ChatLive() {
  const { mutate, cache } = useSWRConfig()
  const me = useMaybeMe()
  const { t, locale } = useLocale()
  const token = useRef<symbol>(Symbol("chat-live"))

  useEffect(() => {
    const mine = token.current
    owners.push(mine)
    return () => {
      const i = owners.indexOf(mine)
      if (i >= 0) owners.splice(i, 1)
    }
  }, [])
  const active = () => owners[0] === token.current
  const { publish } = useRealtimeClient()
  const ctx: Ctx = { mutate, cache, meId: me?.id }

  // /queue/messages carries new messages plus message_updated / message_removed (b909494)
  useRealtime("messages", (payload) => {
    if (!active()) return
    const p = payload as MessageResponse | MessageUpdatedEvent | MessageRemovedEvent
    if ("event" in p && (p.event === "message_updated" || p.event === "message_removed")) {
      applyMessageChange(ctx, p)
      return
    }
    const m = p as MessageResponse
    void applyMessage(ctx, m)
    // Tell the sender it reached this device (rate-limited server side: 4/s per chat)
    if (me && m.senderId !== me.id && m.type !== "system") {
      publish(`/app/conversations/${m.conversationId}/delivered`, { lastMessageId: m.id })
    }
  })

  useRealtime("acks", (a) => {
    // A STOMP send was stored; the message itself follows on /messages
    if (active()) pending.update(a.clientMessageId, { status: "sending" })
  })

  // /queue/receipts: "read" (ReadReceiptResponse) and "delivered" (DeliveryReceiptResponse)
  useRealtime("receipts", (payload) => {
    if (!active()) return
    const r = payload as ReadReceiptResponse | DeliveryReceiptResponse
    if (r.type === "delivered") setDelivered(r.conversationId, r.userId, r.deliveredUpTo)
    else setReceipt(r.conversationId, r.readerId, r.readUpTo)
  })

  useRealtime("reactions", (e) => {
    if (!active() || !cachedPages(cache, keys.messages(e.conversationId))) return
    void mutate(
      infKey(keys.messages(e.conversationId)),
      (pages?: CursorPage<MessageResponse>[]) => editPages(pages, (items) => applyReactionEvent(items, e)),
      { revalidate: false },
    )
  })

  useRealtime("typing", (e) => {
    if (active() && e.userId !== me?.id) setTyping(e.conversationId, e.userId, e.typing)
  })

  useRealtime("conversations", (e) => {
    if (!active()) return
    if (e.event === "removed") {
      // No fetch: the server would only answer 403/404
      forgetConversation(ctx, e.conversationId)
      return
    }
    const kind = e.event as string
    if (kind === "pinned" || kind === "unpinned") {
      // Pinned on another device: move it in the inbox right away (the debounced refresh confirms)
      patchConversation(ctx, e.conversationId, (c) => ({ ...c, pinned: kind === "pinned" }))
    }
    void refreshConversation(ctx, e.conversationId)
    if (e.event === "members_changed") void mutate(chatKeys.members(e.conversationId))
  })

  // Back online after a drop: fetch what we missed (STOMP doesn't replay), then refresh lists once
  useRealtime("reconnected", () => {
    if (active()) void resyncAfterReconnect(ctx)
  })

  // Presence (optional on the server): online dots in the inbox and chat header
  useRealtime("presence", (p) => {
    if (active()) setPresence(ctx, p.userId, p.online, (p as Partial<PresenceEventResponse>).lastActiveAt)
  })

  useRealtime("errors", (err) => {
    if (!active()) return
    toast.error(t({ en: "Something went wrong in chat", km: "មានបញ្ហាក្នុងការជជែក" }), {
      description: errorMessage(new ApiError(err.status, err.code, err.message), locale),
    })
  })

  return null
}
