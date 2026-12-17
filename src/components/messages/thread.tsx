"use client"

/**
 * Chat thread: GET /conversations/{id} + GET /conversations/{id}/messages (newest first, cursor
 * paging upward with the scroll position kept), optimistic sends (text / photo / voice) with
 * clientMessageId, live messages + typing + receipts + reactions via ChatLive → SWR cache,
 * read state over STOMP (REST fallback) while the thread is visible.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowDown,
  ArrowLeft,
  Bell,
  BellOff,
  Image as ImageIcon,
  Info,
  Loader2,
  Mic,
  Minus,
  Send,
  ShieldCheck,
  Smile,
  X,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useMediaQuery } from "@/hooks/use-media-query"
import { useApi, useCursorList, useLoadMoreRef } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { newClientId, optimistic } from "@/lib/api/optimistic"
import { useMe } from "@/lib/auth/session"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtimeClient } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type { ConversationResponse, MessageResponse } from "@/types/api"

import { ChatBubble, type BubbleStatus } from "./chat-bubble"
import { ChatInfo } from "./chat-info"
import {
  findConversation,
  dropConversation,
  distributeConversation,
  markConversationRead,
  patchConversation,
  sendPending,
  forgetConversation,
  isGoneError,
  applyMessageChange,
  asRemoved,
  chatKeys,
} from "./chat-live"
import { prefersReducedMotion } from "./chat-motion"
import { ChatSearch } from "./chat-search"
import { ForwardDialog } from "./forward-dialog"
import { ComposerSkeleton, ThreadBubblesSkeleton, ThreadHeaderSkeleton } from "./page-skeletons"
import {
  openThreads,
  pending,
  useGone,
  usePending,
  useReceipts,
  useTyping,
  type PendingMessage,
  useDelivered,
} from "./chat-store"
import {
  applyReaction,
  conversationTitle,
  dayKey,
  dayLabel,
  firstName,
  MAX_MESSAGE,
  sameRun,
  systemText,
  upsertMessage,
  participantTimes,
  tickFor,
  canEdit,
  canUnsend,
} from "./chat-utils"
import { ConversationAvatar, MESSAGE_PAGE, TypingDots } from "./conversation-list"

const EmojiPicker = dynamic(() => import("./emoji-picker"), {
  ssr: false,
  loading: () => <div className="h-[290px] w-[300px] animate-pulse rounded-[14px] bg-subtle" />,
})

const VoiceRecorder = dynamic(() => import("./voice-recorder"), {
  ssr: false,
  loading: () => <div className="h-11 flex-1 animate-pulse rounded-full bg-subtle" />,
})

type Row =
  | { kind: "message"; m: MessageResponse; status: BubbleStatus; pending?: PendingMessage }
  | { kind: "day"; key: string; iso: string }
  | { kind: "unread"; key: string; count: number }

/** Docked (Messenger-style) window chrome, see chat-dock.tsx */
export interface DockControls {
  onClose: () => void
  onMinimize: () => void
}

export function Thread({ id, dock }: { id: string; dock?: DockControls }) {
  const { t, locale } = useLocale()
  const me = useMe()
  const { mutate, cache } = useSWRConfig()
  const { publish } = useRealtimeClient()
  // Once a chat is known to be gone (403/404, or removed live) nothing fetches it again
  const gone = useGone(id)
  const conv = useApi(gone ? null : keys.conversation(id), () => api.conversations.get(id))
  const list = useCursorList(gone ? null : keys.messages(id), (cursor) =>
    api.conversations.messages(id, { cursor, limit: MESSAGE_PAGE }),
  )
  const pendings = usePending(id)
  const typing = useTyping(id)
  const receipts = useReceipts(id)
  const [infoOpen, setInfoOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  // Info is a side column on wide screens and a sheet below xl — never both
  const wide = useMediaQuery("(min-width: 1280px)")
  // Bubbles only pop in after the first page has painted (history appears without the cascade)
  const firstPaint = useFirstLoad(!list.isLoading && list.items.length > 0)
  const c = conv.data
  const isGroup = c?.type === "group"
  const ctx = useMemo(() => ({ mutate, cache, meId: me.id }), [mutate, cache, me.id])
  // 403 "This match has ended" / 404: drop it from every cache quietly
  useEffect(() => {
    if (conv.error && isGoneError(conv.error)) forgetConversation({ mutate, cache }, id)
  }, [conv.error, mutate, cache, id])

  // Unread count at the moment the chat opened (the chat then marks itself read)
  const [unreadAtOpen, setUnreadAtOpen] = useState<number | null>(
    () => findConversation(cache, id)?.unreadCount ?? null,
  )
  // Not cached at mount: take it from the first conversation response (adjusting state during render)
  if (unreadAtOpen === null && c) setUnreadAtOpen(c.unreadCount)

  // ── Rows (oldest first) ─────────────────────────────────────────
  const confirmed = list.items
  // First unread = the Nth newest message from others (N = unread count when the chat opened)
  const firstUnreadId = useMemo(() => {
    if (!unreadAtOpen) return null
    const fromOthers = confirmed.filter((m) => m.senderId !== me.id && m.type !== "system")
    return fromOthers[Math.min(unreadAtOpen, fromOthers.length) - 1]?.id ?? null
  }, [unreadAtOpen, confirmed, me.id])
  const newestMine = confirmed.find((m) => m.senderId === me.id && m.type !== "system" && !m.removed)
  const newestMineId = newestMine?.id
  // Sent → delivered → seen for my newest message: server readStates + live receipts (b909494)
  const delivered = useDelivered(id)
  const members = useApi(isGroup ? chatKeys.members(id) : null, () => api.conversations.members(id))
  const tick = useMemo(() => {
    if (!c || !newestMine) return null
    const people: { id: string; avatarUrl: string | null; name: string }[] = c.otherUser
      ? [{ id: c.otherUser.id, avatarUrl: c.otherUser.avatarUrl, name: c.otherUser.displayName }]
      : (members.data ?? [])
          .filter((x) => x.user.id !== me.id && !x.isRequest)
          .map((x) => ({ id: x.user.id, avatarUrl: x.user.avatarUrl, name: x.user.displayName }))
    const ids = people.length
      ? people.map((x) => x.id)
      : (c.readStates ?? []).map((r) => r.userId).filter((u) => u !== me.id)
    const times = ids.map((uid) => participantTimes(c, uid, { read: receipts[uid], delivered: delivered[uid] }))
    const t0 = Date.parse(newestMine.createdAt)
    const seenBy = people.filter((_, i) => times[i]?.read && Date.parse(times[i].read!) >= t0)
    return { state: tickFor(newestMine, times), seenBy, anySeen: seenBy.length }
  }, [c, newestMine, members.data, receipts, delivered, me.id])

  const tickState = tick?.state === "seen" ? "seen" : tick?.state
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    const ordered = [...confirmed].reverse()
    const sentIds = new Set(confirmed.map((m) => m.clientMessageId).filter(Boolean))
    const extra = pendings.filter((p) => !sentIds.has(p.clientMessageId))
    const all: { m: MessageResponse; p?: PendingMessage }[] = [
      ...ordered.map((m) => ({ m })),
      ...extra.map((p) => ({ m: toMessage(p, me), p })),
    ]
    let lastDay = ""
    for (const { m, p } of all) {
      const d = dayKey(m.createdAt)
      if (d !== lastDay) {
        out.push({ kind: "day", key: `day-${d}`, iso: m.createdAt })
        lastDay = d
      }
      if (m.id === firstUnreadId) out.push({ kind: "unread", key: "unread", count: unreadAtOpen ?? 0 })
      out.push({
        kind: "message",
        m,
        pending: p,
        status: p ? p.status : m.id === newestMineId ? (tickState ?? "sent") : null,
      })
    }
    return out
  }, [confirmed, pendings, me, newestMineId, firstUnreadId, unreadAtOpen, tickState])

  // ── Scrolling: start at the bottom, keep position when older pages load, follow new messages ──
  const scroller = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)
  const [unseen, setUnseen] = useState(0)
  const [farUp, setFarUp] = useState(false)
  const prev = useRef<{ oldest?: string; newest?: string; height: number }>({ height: 0 })
  const messageRows = rows.filter((r): r is Extract<Row, { kind: "message" }> => r.kind === "message")
  const oldest = messageRows[0]?.m.id
  const newest = messageRows[messageRows.length - 1]?.m.id
  const newestRow = messageRows[messageRows.length - 1]

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const p = prev.current
    if (!p.newest && newest) {
      // Wait (hidden, so nothing visibly jumps) until the unread count is known — the conversation
      // request runs in parallel with the messages, so this is at most a few ms after a cold load
      if (unreadAtOpen === null && !conv.error) {
        el.style.visibility = "hidden"
        return
      }
      el.style.visibility = ""
      // First paint: open at the first unread message when there is one, else at the bottom
      const unread = firstUnreadId ? document.getElementById("unread-divider") : null
      if (unread && unread.offsetTop > el.clientHeight * 0.6) {
        el.scrollTop = Math.max(0, unread.offsetTop - 72)
        atBottom.current = false
        setFarUp(true)
      } else {
        el.scrollTop = el.scrollHeight
      }
    } else if (p.oldest && oldest !== p.oldest && newest === p.newest) {
      el.scrollTop += el.scrollHeight - p.height // older history above: keep the reader's place
    } else if (newest !== p.newest && atBottom.current) {
      el.scrollTop = el.scrollHeight // pinned: the new bubble slides in on its own (transform only)
    } else if (newest !== p.newest && newestRow?.m.senderId === me.id) {
      // I sent while scrolled up: glide down to my message
      atBottom.current = true
      el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" })
    } else if (newest !== p.newest) {
      setUnseen((n) => n + 1)
    }
    prev.current = { oldest, newest, height: el.scrollHeight }
  }, [oldest, newest, newestRow, me.id, firstUnreadId, unreadAtOpen, conv.error])

  // Content that grows after layout (typing row, status lines, images decoding) keeps the view
  // pinned to the bottom — only while the reader is at the bottom
  const content = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scroller.current
    const inner = content.current
    if (!el || !inner) return
    const ro = new ResizeObserver(() => {
      if (atBottom.current) el.scrollTop = el.scrollHeight
    })
    ro.observe(inner)
    return () => ro.disconnect()
  }, [])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const fromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    atBottom.current = fromBottom < 120
    if (atBottom.current) setUnseen(0)
    const far = fromBottom > 160 // just past the "at bottom" zone, so short screens get the pill too
    setFarUp((f) => (f === far ? f : far))
  }, [])

  const topRef = useLoadMoreRef(list, "600px 0px")

  // ── Visible thread: no unread bumps, mark read ──────────────────
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible")
    update()
    document.addEventListener("visibilitychange", update)
    return () => document.removeEventListener("visibilitychange", update)
  }, [])
  useEffect(() => {
    if (!visible) return
    openThreads.add(id)
    return () => void openThreads.delete(id)
  }, [id, visible])

  const lastMarked = useRef<string | null>(null)
  const newestFromOther = confirmed.find((m) => m.senderId !== me.id)
  useEffect(() => {
    // Requests stay unread for the sender until accepted (the banner says so)
    if (!visible || !c || c.isRequest || !newestFromOther) return
    if (lastMarked.current === newestFromOther.id) return
    lastMarked.current = newestFromOther.id
    markConversationRead(ctx, id, newestFromOther.id, publish)
  }, [visible, c, newestFromOther, id, ctx, publish])

  // ── Sending ─────────────────────────────────────────────────────
  const failText = t({ en: "Message not sent", km: "សារមិនបានផ្ញើ" })
  const enqueue = useCallback(
    (p: Omit<PendingMessage, "clientMessageId" | "conversationId" | "status" | "createdAt">) => {
      const full: PendingMessage = {
        ...p,
        clientMessageId: newClientId(),
        conversationId: id,
        status: "sending",
        createdAt: new Date().toISOString(),
      }
      pending.add(full)
      atBottom.current = true
      void sendPending(ctx, full, failText, locale)
    },
    [id, ctx, failText, locale],
  )
  const retry = (p: PendingMessage) => void sendPending(ctx, p, failText, locale)

  async function saveEdit(m: MessageResponse, text: string) {
    setEditing(null)
    if (text === m.text) return
    await optimistic({
      apply: () =>
        applyMessageChange(ctx, {
          event: "message_updated",
          message: { ...m, text, edited: true, editedAt: new Date().toISOString() },
        }),
      rollback: () => applyMessageChange(ctx, { event: "message_updated", message: m }),
      request: () => api.messages.edit(m.id, text),
      onSuccess: (saved) => applyMessageChange(ctx, { event: "message_updated", message: saved }),
      failMessage: t({ en: "Couldn’t edit", km: "មិនអាចកែបានទេ" }),
      locale,
    })
  }

  // ── Reactions (optimistic) ──────────────────────────────────────
  async function react(m: MessageResponse, emoji: string | null) {
    const before = m
    await optimistic({
      apply: () => list.update((items) => items.map((x) => (x.id === m.id ? applyReaction(x, me.id, emoji) : x))),
      rollback: () => list.update((items) => items.map((x) => (x.id === m.id ? before : x))),
      request: () => (emoji ? api.messages.react(m.id, emoji) : api.messages.unreact(m.id)),
      onSuccess: (res) => list.update((items) => upsertMessage(items, res)),
      failMessage: t({ en: "Couldn’t react", km: "មិនអាចប្រតិកម្មបានទេ" }),
      locale,
    })
  }

  // Stable callbacks so memoized rows only re-render when their own message changes
  // Composer modes + dialogs driven by the bubble menu
  const [replyTo, setReplyTo] = useState<MessageResponse | null>(null)
  const [editing, setEditing] = useState<MessageResponse | null>(null)
  const [forwarding, setForwarding] = useState<MessageResponse | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)

  async function unsend(m: MessageResponse) {
    await optimistic({
      apply: () => applyMessageChange(ctx, { event: "message_updated", message: asRemoved(m) }),
      rollback: () => applyMessageChange(ctx, { event: "message_updated", message: m }),
      request: () => api.messages.remove(m.id, "everyone"),
      failMessage: t({ en: "Couldn’t unsend", km: "មិនអាចដកបានទេ" }),
      locale,
    })
  }
  async function deleteForMe(m: MessageResponse) {
    await optimistic({
      apply: () => list.update((items) => items.filter((x) => x.id !== m.id)),
      rollback: () => void list.refresh(),
      request: () => api.messages.remove(m.id, "me"),
      failMessage: t({ en: "Couldn’t delete", km: "មិនអាចលុបបានទេ" }),
      locale,
    })
  }
  function action(kind: MessageAction, m: MessageResponse) {
    if (kind === "reply") {
      setEditing(null)
      setReplyTo(m)
    } else if (kind === "edit") {
      setReplyTo(null)
      setEditing(m)
    } else if (kind === "forward") setForwarding(m)
    else if (kind === "unsend") void unsend(m)
    else if (kind === "deleteForMe") void deleteForMe(m)
  }

  /** Search result → scroll to it, loading older pages (up to 6) until it's there */
  async function jumpTo(m: MessageResponse) {
    setSearchOpen(false)
    for (let i = 0; i < 6; i++) {
      const el = document.getElementById(`msg-${m.id}`)
      if (el) {
        atBottom.current = false
        el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" })
        el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 700, easing: "ease-out" })
        return
      }
      if (!list.hasMore) break
      list.loadMore()
      await new Promise((r) => setTimeout(r, 700))
    }
    toast(t({ en: "That message is further back in the chat", km: "សារនោះនៅខាងដើមការជជែកទៀត" }))
  }

  const handlers = useRef({ react, retry, refresh: list.refresh, action })
  useEffect(() => {
    handlers.current = { react, retry, refresh: list.refresh, action }
  })
  const onAction = useCallback((kind: MessageAction, m: MessageResponse) => handlers.current.action(kind, m), [])
  const onReact = useCallback((m: MessageResponse, e: string | null) => void handlers.current.react(m, e), [])
  const onRetry = useCallback((p: PendingMessage) => handlers.current.retry(p), [])
  const onExpired = useCallback(() => void handlers.current.refresh(), [])

  async function toggleMute() {
    if (!c) return
    const next = !c.muted
    await optimistic({
      apply: () => patchConversation(ctx, id, (x) => ({ ...x, muted: next })),
      rollback: () => patchConversation(ctx, id, (x) => ({ ...x, muted: !next })),
      request: () => (next ? api.conversations.mute(id) : api.conversations.unmute(id)),
      failMessage: t({ en: "Couldn’t change notifications", km: "មិនអាចប្តូរការជូនដំណឹងបានទេ" }),
      locale,
    })
    void mutate(keys.conversation(id), (x?: ConversationResponse) => x && { ...x, muted: next }, { revalidate: false })
  }

  // ── Render ──────────────────────────────────────────────────────
  if (gone || (conv.error && !c)) {
    const unavailable = gone || isGoneError(conv.error)
    return (
      <div className={cn("flex min-w-0 flex-1 flex-col", dock ? "h-full" : "h-dvh")}>
        {dock ? <DockHeader id={id} c={c} dock={dock} /> : <BackBar />}
        <div className="flex flex-1 items-center justify-center p-6">
          {unavailable ? (
            <EmptyState
              className="animate-fade-in"
              icon={<ShieldCheck />}
              title={t({ en: "This chat isn’t available anymore", km: "ការជជែកនេះលែងមានទៀតហើយ" })}
              description={t({
                en: "The match may have ended, or you’re no longer in this conversation.",
                km: "ការត្រូវគ្នាប្រហែលជាបានបញ្ចប់ ឬអ្នកលែងនៅក្នុងការសន្ទនានេះទៀតហើយ។",
              })}
              action={
                <Button asChild variant="outline">
                  <Link href="/messages">{t({ en: "Back to chats", km: "ត្រឡប់ទៅការជជែក" })}</Link>
                </Button>
              }
            />
          ) : (
            <InlineError error={conv.error} onRetry={() => void conv.mutate()} />
          )}
        </div>
      </div>
    )
  }

  const typingNames = typing
    .map((uid) =>
      c?.otherUser?.id === uid
        ? c.otherUser.displayName
        : confirmed.find((m) => m.senderId === uid)?.sender?.displayName,
    )
    .filter(Boolean) as string[]

  return (
    <div className={cn("flex min-w-0 flex-1", dock ? "h-full" : "h-dvh")}>
      <section
        aria-label={
          c ? t({ en: `Chat with ${conversationTitle(c)}`, km: `ជជែកជាមួយ ${conversationTitle(c)}` }) : undefined
        }
        className="relative flex min-w-0 flex-1 flex-col bg-background"
        onDragOver={(e) => {
          if (!c || !e.dataTransfer.types.includes("Files")) return
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={(e) => {
          if (!c) return
          e.preventDefault()
          setDragging(false)
          for (const file of imagesFrom(e.dataTransfer.files)) {
            enqueue({ type: "image", file, previewUrl: URL.createObjectURL(file) })
          }
        }}
      >
        {dragging && (
          <div className="pointer-events-none absolute inset-2 z-20 flex animate-fade-in items-center justify-center rounded-[20px] border-2 border-dashed border-primary bg-brand-soft/80 text-title-m text-on-soft">
            {t({ en: "Drop photos to send", km: "ទម្លាក់រូបថតដើម្បីផ្ញើ" })}
          </div>
        )}
        {dock ? (
          <DockHeader id={id} c={c} dock={dock} typingNames={typingNames} />
        ) : (
          <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-5 md:pr-16">
            <Link
              href="/messages"
              aria-label={t({ en: "Back to chats", km: "ត្រឡប់ទៅការជជែក" })}
              className="flex size-10 items-center justify-center rounded-full hover:bg-subtle lg:hidden"
            >
              <ArrowLeft className="size-6" />
            </Link>
            {c ? (
              <>
                {c.otherUser ? (
                  <Link
                    href={`/u/${c.otherUser.username}`}
                    className="rounded-full outline-none focus-visible:shadow-focus"
                  >
                    <ConversationAvatar c={c} size={44} />
                  </Link>
                ) : (
                  <ConversationAvatar c={c} size={44} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-title-m">{conversationTitle(c)}</p>
                  <p className="truncate text-caption">
                    {typingNames.length > 0 ? (
                      <span className="animate-fade-in text-brand-text">
                        {isGroup
                          ? t({
                              en: `${typingNames.map(firstName).join(", ")} typing…`,
                              km: `${typingNames.map(firstName).join(", ")} កំពុងវាយ…`,
                            })
                          : t({ en: "typing…", km: "កំពុងវាយ…" })}
                      </span>
                    ) : isGroup ? (
                      <span className="text-faint">
                        {t({ en: `${c.memberCount} members`, km: `សមាជិក ${c.memberCount} នាក់` })}
                      </span>
                    ) : c.otherUserOnline ? (
                      <span className="text-success">{t({ en: "Active now", km: "កំពុងសកម្ម" })}</span>
                    ) : c.otherUserLastActiveAt ? (
                      <span className="text-faint">
                        {t({ en: "Active ", km: "សកម្ម " })}
                        <RelativeTime iso={c.otherUserLastActiveAt} long />
                      </span>
                    ) : (
                      <span className="text-faint">@{c.otherUser?.username}</span>
                    )}
                  </p>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hidden press sm:inline-flex"
                      aria-pressed={c.muted}
                      aria-label={
                        c.muted
                          ? t({ en: "Unmute chat", km: "បើកសំឡេងការជជែក" })
                          : t({ en: "Mute chat", km: "បិទសំឡេងការជជែក" })
                      }
                      onClick={toggleMute}
                    >
                      {/* Shows the current state: crossed bell = this chat is muted */}
                      {c.muted ? <BellOff className="text-faint" /> : <Bell />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {c.muted
                      ? t({ en: "Unmute chat", km: "បើកសំឡេងការជជែក" })
                      : t({ en: "Mute chat", km: "បិទសំឡេងការជជែក" })}
                  </TooltipContent>
                </Tooltip>
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-md:size-11"
                  aria-label={t({ en: "Search in this chat", km: "ស្វែងរកក្នុងការជជែកនេះ" })}
                  aria-pressed={searchOpen}
                  onClick={() => setSearchOpen((o) => !o)}
                >
                  <Search />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-md:size-11"
                  aria-label={t({ en: "Chat info", km: "ព័ត៌មានការជជែក" })}
                  aria-pressed={infoOpen}
                  onClick={() => setInfoOpen((o) => !o)}
                >
                  <Info />
                </Button>
              </>
            ) : (
              <ThreadHeaderSkeleton />
            )}
          </header>
        )}

        {searchOpen && !dock && (
          <ChatSearch conversationId={id} onPick={(m) => void jumpTo(m)} onClose={() => setSearchOpen(false)} />
        )}
        <div className="relative min-h-0 flex-1">
          <div
            ref={scroller}
            onScroll={onScroll}
            className={cn("h-full overflow-y-auto px-3 [overflow-anchor:none]", dock ? "py-3" : "py-5 md:px-6")}
            aria-live="polite"
            aria-relevant="additions"
          >
            <div ref={content}>
              {/* Older history: bubble skeletons above the first message (the scroll anchoring keeps the place) */}
              <div ref={topRef} className="min-h-6">
                {list.hasMore && !list.isLoading && (
                  <div className="pb-3" aria-label={t({ en: "Loading earlier messages", km: "កំពុងផ្ទុកសារមុនៗ" })}>
                    <ThreadBubblesSkeleton count={3} />
                  </div>
                )}
              </div>
              {list.isLoading ? (
                <ThreadBubblesSkeleton />
              ) : list.error && confirmed.length === 0 ? (
                <InlineError className="mx-auto max-w-md" error={list.error} onRetry={() => void list.refresh()} />
              ) : (
                <ol className="mx-auto flex max-w-[760px] flex-col">
                  {rows.length === 0 && c && <ThreadIntro c={c} />}
                  {rows.map((r, i) => {
                    if (r.kind === "unread") {
                      return (
                        <li
                          key={r.key}
                          id="unread-divider"
                          lang={locale}
                          className="my-3 flex items-center gap-3 text-caption font-semibold text-brand-text"
                          role="separator"
                        >
                          <span className="h-px flex-1 bg-primary/40" />
                          {t({ en: `${r.count} unread`, km: `មិនទាន់អាន ${r.count}` })}
                          <span className="h-px flex-1 bg-primary/40" />
                        </li>
                      )
                    }
                    if (r.kind === "day") {
                      return (
                        <li
                          key={r.key}
                          lang={locale}
                          className="my-3 flex items-center gap-3 text-caption text-faint"
                          role="separator"
                        >
                          <span className="h-px flex-1 bg-line" />
                          {dayLabel(r.iso, locale)}
                          <span className="h-px flex-1 bg-line" />
                        </li>
                      )
                    }
                    const { m } = r
                    const before =
                      rows[i - 1]?.kind === "message" ? (rows[i - 1] as { m: MessageResponse }).m : undefined
                    const after =
                      rows[i + 1]?.kind === "message" ? (rows[i + 1] as { m: MessageResponse }).m : undefined
                    const seen = m.id === newestMineId && tick && tick.anySeen > 0 && !r.pending
                    const seenLabel = seen
                      ? isGroup
                        ? t({ en: `Seen by ${tick.anySeen}`, km: `បានឃើញដោយ ${tick.anySeen}` })
                        : t({ en: "Seen", km: "បានឃើញ" })
                      : undefined
                    return (
                      <MessageRow
                        key={r.pending ? r.pending.clientMessageId : (m.clientMessageId ?? m.id)}
                        m={m}
                        pending={r.pending}
                        status={seenLabel ? null : r.status}
                        seenLabel={seenLabel}
                        seenBy={seen ? tick.seenBy : undefined}
                        meId={me.id}
                        isGroup={!!isGroup}
                        joinedAbove={sameRun(before, m)}
                        joinedBelow={sameRun(m, after)}
                        live={!firstPaint && (!!r.pending || i >= rows.length - 3)}
                        onReact={onReact}
                        onRetry={onRetry}
                        onExpired={onExpired}
                        onAction={onAction}
                      />
                    )
                  })}
                  {/* Typing: always mounted, height collapses and dots fade — no jump */}
                  <li
                    className="collapsible"
                    data-collapsed={typing.length === 0}
                    aria-hidden={typing.length === 0}
                    aria-label={typing.length ? t({ en: "typing", km: "កំពុងវាយ" }) : undefined}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={cn(
                          "mt-3 flex items-end gap-2 transition-opacity duration-standard",
                          typing.length ? "opacity-100" : "opacity-0",
                        )}
                      >
                        {c && (
                          <UserAvatar
                            src={
                              c.otherUser?.avatarUrl ??
                              confirmed.find((m) => m.senderId === typing[0])?.sender?.avatarUrl
                            }
                            name={
                              c.otherUser?.displayName ??
                              confirmed.find((m) => m.senderId === typing[0])?.sender?.displayName
                            }
                            alt=""
                            size={28}
                          />
                        )}
                        <span className="flex h-9 items-center rounded-[18px] rounded-bl-[6px] border border-line bg-bubble-received px-3.5 text-faint">
                          {typing.length > 0 && <TypingDots />}
                        </span>
                      </div>
                    </div>
                  </li>
                </ol>
              )}
            </div>
          </div>
          {(unseen > 0 || farUp) && (
            <button
              type="button"
              onClick={() => {
                scroller.current?.scrollTo({
                  top: scroller.current.scrollHeight,
                  behavior: prefersReducedMotion() ? "auto" : "smooth",
                })
                setUnseen(0)
              }}
              className="absolute bottom-4 left-1/2 flex h-9 -translate-x-1/2 press animate-scale-in items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-label-s text-brand-text shadow-lg outline-none focus-visible:shadow-focus max-md:h-11"
            >
              <ArrowDown className="size-4" />
              {unseen > 0
                ? t({
                    en: unseen === 1 ? "1 new message" : `${unseen} new messages`,
                    km: `សារថ្មី ${unseen}`,
                  })
                : t({ en: "Latest", km: "ចុងក្រោយ" })}
            </button>
          )}
        </div>

        {c?.isRequest && <RequestBanner c={c} />}
        {c ? (
          <Composer
            c={c}
            onSend={enqueue}
            replyTo={replyTo}
            editing={editing}
            onCancelMode={() => {
              setReplyTo(null)
              setEditing(null)
            }}
            onEdit={(m, text) => void saveEdit(m, text)}
          />
        ) : (
          <ComposerSkeleton />
        )}
        <ForwardDialog message={forwarding} onOpenChange={(o) => !o && setForwarding(null)} />
      </section>

      {c && !dock && infoOpen && wide && (
        <aside
          aria-label={t({ en: "Chat info", km: "ព័ត៌មានការជជែក" })}
          className="hidden w-[320px] shrink-0 animate-fade-in overflow-y-auto border-l border-line bg-surface p-5 xl:block"
        >
          <ChatInfo c={c} onClose={() => setInfoOpen(false)} />
        </aside>
      )}
      {c && !dock && !wide && (
        <Sheet open={infoOpen} onOpenChange={setInfoOpen}>
          <SheetContent side="right" className="w-[340px] max-w-full overflow-y-auto p-5 xl:hidden">
            <SheetTitle className="sr-only">{t({ en: "Chat info", km: "ព័ត៌មានការជជែក" })}</SheetTitle>
            <SheetDescription className="sr-only">
              {t({ en: "Members and settings for this chat", km: "សមាជិក និងការកំណត់សម្រាប់ការជជែកនេះ" })}
            </SheetDescription>
            <ChatInfo c={c} />
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}

function toMessage(
  p: PendingMessage,
  me: { id: string; username: string; displayName: string; avatarUrl: string | null },
): MessageResponse {
  return {
    id: `pending:${p.clientMessageId}`,
    conversationId: p.conversationId,
    senderId: me.id,
    sender: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
    clientMessageId: p.clientMessageId,
    type: p.type,
    text: p.text ?? null,
    media: p.previewUrl
      ? {
          id: "local",
          kind: p.type === "voice" ? "audio" : "image",
          url: p.previewUrl,
          width: null,
          height: null,
          durationMs: p.durationMs ?? null,
        }
      : null,
    storyId: null,
    sharedPostId: null,
    sharedReelId: null,
    replyTo: p.replyTo ?? null,
    reactions: [],
    createdAt: p.createdAt,
  }
}

function BackBar() {
  const { t } = useLocale()
  return (
    <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 lg:hidden">
      <Link
        href="/messages"
        aria-label={t({ en: "Back to chats", km: "ត្រឡប់ទៅការជជែក" })}
        className="flex size-10 items-center justify-center rounded-full hover:bg-subtle"
      >
        <ArrowLeft className="size-6" />
      </Link>
    </header>
  )
}

function ThreadIntro({ c }: { c: ConversationResponse }) {
  const { t } = useLocale()
  return (
    <li className="flex animate-fade-in flex-col items-center py-10 text-center">
      <ConversationAvatar c={c} size={88} />
      <p className="mt-3 text-title-l">{conversationTitle(c)}</p>
      {c.otherUser && <p className="text-caption text-faint">@{c.otherUser.username}</p>}
      <p className="mt-2 text-body-s text-muted-foreground">
        {t({ en: "Say hi 👋 Messages appear here.", km: "និយាយសួស្តី 👋 សារនឹងបង្ហាញនៅទីនេះ។" })}
      </p>
    </li>
  )
}

/** Message request: accept (POST …/accept) or delete (DELETE …/{id} clears it for me) or block. */
function RequestBanner({ c }: { c: ConversationResponse }) {
  const { t, locale } = useLocale()
  const { mutate, cache } = useSWRConfig()
  const router = useRouter()
  const [busy, setBusy] = useState<null | "accept" | "delete" | "block">(null)
  const name = conversationTitle(c)

  async function run(kind: "accept" | "delete" | "block") {
    setBusy(kind)
    try {
      if (kind === "accept") {
        await api.conversations.accept(c.id)
        const next = { ...c, isRequest: false }
        distributeConversation({ mutate, cache }, next)
        void mutate(keys.conversation(c.id), next, { revalidate: false })
        toast.success(t({ en: `You can now chat with ${name}`, km: `ឥឡូវអ្នកអាចជជែកជាមួយ ${name}` }))
      } else {
        if (kind === "block" && c.otherUser) await api.users.block(c.otherUser.id)
        else await api.conversations.clear(c.id)
        dropConversation({ mutate, cache }, c.id)
        router.push("/messages/requests")
      }
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="shrink-0 animate-slide-up border-t border-line bg-brand-soft/60 px-4 py-3">
      <p className="mx-auto max-w-[760px] text-center text-body-s text-on-soft">
        {t({
          en: `${name} wants to message you. They won’t know you’ve seen it until you accept.`,
          km: `${name} ចង់ផ្ញើសារមកអ្នក។ គេមិនដឹងថាអ្នកបានឃើញទេ រហូតដល់អ្នកទទួល។`,
        })}
      </p>
      <div className="mx-auto mt-2 grid max-w-[420px] grid-cols-3 gap-2">
        <Button size="sm" className="press" disabled={!!busy} onClick={() => run("accept")}>
          {busy === "accept" && <Loader2 className="animate-spin" />}
          {t({ en: "Accept", km: "ទទួល" })}
        </Button>
        <Button size="sm" variant="outline" disabled={!!busy} onClick={() => run("delete")}>
          {t({ en: "Delete", km: "លុប" })}
        </Button>
        {c.otherUser && (
          <Button size="sm" variant="destructive-soft" disabled={!!busy} onClick={() => run("block")}>
            {t({ en: "Block", km: "ប្លុក" })}
          </Button>
        )}
      </div>
    </div>
  )
}

/** Typing: the server accepts one typing event per 2 s, so "typing" is re-sent every 3 s and "stopped" after 4 s idle. */
function useTypingPublisher(id: string) {
  const { publish } = useRealtimeClient()
  const lastSent = useRef(0)
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const on = useRef(false)

  // Every event (true or false) waits until 2.1 s after the previous one, or the server drops it
  const send = useCallback(
    (typing: boolean) => {
      const wait = Math.max(0, lastSent.current + 2_100 - Date.now())
      lastSent.current = Date.now() + wait
      setTimeout(() => {
        if (on.current === typing) publish(`/app/conversations/${id}/typing`, { typing })
      }, wait)
    },
    [id, publish],
  )

  const stop = useCallback(() => {
    clearTimeout(idle.current)
    if (!on.current) return
    on.current = false
    send(false)
  }, [send])

  const ping = useCallback(() => {
    if (!on.current || Date.now() - lastSent.current > 3_000) {
      on.current = true
      send(true)
    }
    clearTimeout(idle.current)
    idle.current = setTimeout(stop, 4_000)
  }, [send, stop])

  useEffect(() => stop, [stop])
  return { ping, stop }
}

const drafts = new Map<string, string>()

type MessageAction = "reply" | "forward" | "edit" | "unsend" | "deleteForMe"

/** Quote shown on an optimistic reply until the server's replyTo arrives */
const replyPreview = (m: MessageResponse) => ({
  id: m.id,
  senderId: m.senderId,
  senderName: m.sender?.displayName ?? null,
  type: m.type,
  text: m.text,
  unavailable: false,
})

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
/** Images from a paste or a drop (the backend accepts jpeg / png / webp, 10 per go) */
const imagesFrom = (list: FileList | null | undefined) =>
  Array.from(list ?? [])
    .filter((f) => IMAGE_TYPES.includes(f.type))
    .slice(0, 10)

function Composer({
  c,
  onSend,
  replyTo,
  editing,
  onCancelMode,
  onEdit,
}: {
  c: ConversationResponse
  onSend: (p: Omit<PendingMessage, "clientMessageId" | "conversationId" | "status" | "createdAt">) => void
  replyTo: MessageResponse | null
  editing: MessageResponse | null
  onCancelMode: () => void
  onEdit: (m: MessageResponse, text: string) => void
}) {
  const { t } = useLocale()
  // Draft per conversation: survives minimising a docked window and navigating away
  const [text, setText] = useState(() => drafts.get(c.id) ?? "")
  useEffect(() => {
    if (text) drafts.set(c.id, text)
    else drafts.delete(c.id)
  }, [c.id, text])
  const [recording, setRecording] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const typing = useTypingPublisher(c.id)
  const name = conversationTitle(c)
  const km = hasKhmer(text)

  // Auto-grow up to ~5 lines
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [text])

  // Edit mode: the draft is parked and the message text goes into the input; Esc / ✕ restores it
  const [stash, setStash] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  if ((editing?.id ?? null) !== editingId) {
    setEditingId(editing?.id ?? null)
    if (editing) {
      setStash(text)
      setText(editing.text ?? "")
    }
  }
  useEffect(() => {
    if (replyTo || editing) area.current?.focus()
  }, [replyTo, editing])
  function cancelMode() {
    if (editing) {
      setText(stash)
      setStash("")
    }
    onCancelMode()
  }

  const [emojiOpen, setEmojiOpen] = useState(false)
  /** Insert at the caret (keeps the picker open for a few in a row) */
  function insertEmoji(emoji: string) {
    const el = area.current
    const start = el?.selectionStart ?? text.length
    const end = el?.selectionEnd ?? text.length
    setText(text.slice(0, start) + emoji + text.slice(end))
    typing.ping()
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault()
    const value = text.trim()
    if (!value) return
    if (editing) {
      onEdit(editing, value)
      setText(stash)
      setStash("")
      return
    }
    onSend({ type: "text", text: value, ...(replyTo ? { replyTo: replyPreview(replyTo) } : {}) })
    onCancelMode()
    setText("")
    typing.stop()
    area.current?.focus()
  }

  return (
    <>
      {(replyTo || editing) && (
        <div className="flex shrink-0 animate-slide-up items-center gap-3 border-t border-line bg-surface px-4 pt-2.5 md:px-6">
          <span className="h-9 w-[3px] shrink-0 rounded-full bg-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-label-s text-brand-text">
              {editing
                ? t({ en: "Editing message", km: "កំពុងកែសារ" })
                : t({
                    en: `Replying to ${replyTo?.sender?.displayName ?? ""}`,
                    km: `កំពុងឆ្លើយតប ${replyTo?.sender?.displayName ?? ""}`,
                  })}
            </span>
            <span className="block truncate text-body-s text-muted-foreground">
              {(editing ?? replyTo)?.text ?? t({ en: "Attachment", km: "ឯកសារភ្ជាប់" })}
            </span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="max-md:size-11"
            aria-label={t({ en: "Cancel", km: "បោះបង់" })}
            onClick={cancelMode}
          >
            <X />
          </Button>
        </div>
      )}
      <form
        onSubmit={submit}
        onKeyDown={(e) => e.key === "Escape" && (replyTo || editing) && cancelMode()}
        className={cn(
          "flex shrink-0 items-end gap-1 bg-surface px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-5",
          !(replyTo || editing) && "border-t border-line",
        )}
      >
        {recording ? (
          <VoiceRecorder
            onCancel={() => setRecording(false)}
            onError={(msg) => {
              setRecording(false)
              toast.error(msg)
            }}
            onDone={(file, durationMs) => {
              setRecording(false)
              onSend({ type: "voice", file, durationMs, previewUrl: URL.createObjectURL(file) })
            }}
          />
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t({ en: "Send a photo", km: "ផ្ញើរូបថត" })}
              className="press text-brand-text"
              onClick={() => fileRef.current?.click()}
            >
              <ImageIcon />
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(e) => {
                for (const file of Array.from(e.target.files ?? []).slice(0, 10)) {
                  onSend({ type: "image", file, previewUrl: URL.createObjectURL(file) })
                }
                e.target.value = ""
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t({ en: "Record a voice note", km: "ថតសារសំឡេង" })}
              className="press text-brand-text"
              onClick={() => setRecording(true)}
            >
              <Mic />
            </Button>
            <label className="flex min-h-11 min-w-0 flex-1 items-center rounded-[22px] bg-subtle py-1.5 pr-3 pl-4 focus-within:shadow-focus">
              <span className="sr-only">{t({ en: `Message ${name}`, km: `ផ្ញើសារទៅ ${name}` })}</span>
              <textarea
                ref={area}
                rows={1}
                value={text}
                maxLength={MAX_MESSAGE}
                lang={km ? "km" : undefined}
                onChange={(e) => {
                  setText(e.target.value)
                  if (e.target.value.trim()) typing.ping()
                  else typing.stop()
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    submit()
                  }
                }}
                onBlur={typing.stop}
                onPaste={(e) => {
                  const files = imagesFrom(e.clipboardData?.files)
                  if (!files.length) return
                  e.preventDefault()
                  for (const file of files) onSend({ type: "image", file, previewUrl: URL.createObjectURL(file) })
                }}
                placeholder={t({ en: "Write a message…", km: "សរសេរសារ…" })}
                className={cn(
                  "max-h-[140px] min-w-0 flex-1 resize-none bg-transparent py-1 outline-none placeholder:text-faint",
                  km ? "font-khmer text-km-body" : "text-body-m",
                )}
              />
              <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={t({ en: "Emoji", km: "អារម្មណ៍" })}
                    className="-mr-1 ml-1 flex size-9 shrink-0 items-center justify-center self-end rounded-full text-muted-foreground outline-none hover:bg-pressed hover:text-foreground focus-visible:shadow-focus aria-expanded:text-brand-text max-md:size-11"
                  >
                    <Smile className="size-5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align="end"
                  className="w-auto p-0"
                  // Picking returns focus to the input (caret); that must not close the picker
                  onFocusOutside={(e) => e.preventDefault()}
                >
                  {emojiOpen && <EmojiPicker onPick={insertEmoji} />}
                </PopoverContent>
              </Popover>
            </label>
          </>
        )}
        {!recording && (
          <Button
            type="submit"
            size="icon"
            aria-label={t({ en: "Send", km: "ផ្ញើ" })}
            disabled={!text.trim()}
            className={cn("ml-1 press transition-transform duration-micro", text.trim() ? "scale-100" : "scale-90")}
          >
            <Send />
          </Button>
        )}
      </form>
    </>
  )
}

/** One message row. Memoized: a new message or a status change re-renders only the rows that changed. */
const MessageRow = memo(function MessageRow({
  m,
  pending: p,
  status,
  seenLabel,
  meId,
  isGroup,
  joinedAbove,
  joinedBelow,
  live,
  onReact,
  onRetry,
  onExpired,
  onAction,
  seenBy,
}: {
  m: MessageResponse
  pending?: PendingMessage
  status: BubbleStatus
  seenLabel?: string
  seenBy?: { id: string; avatarUrl: string | null; name: string }[]
  onAction: (kind: MessageAction, m: MessageResponse) => void
  meId: string
  isGroup: boolean
  joinedAbove: boolean
  joinedBelow: boolean
  live: boolean
  onReact: (m: MessageResponse, emoji: string | null) => void
  onRetry: (p: PendingMessage) => void
  onExpired: () => void
}) {
  const { t } = useLocale()
  const mine = m.senderId === meId
  if (m.type === "system") {
    const text = t(systemText(m, meId))
    return (
      <li className={cn("my-2 flex justify-center", live && "animate-fade-in")}>
        <p
          lang={hasKhmer(text) ? "km" : undefined}
          className="rounded-full bg-subtle px-3 py-1 text-center text-caption text-muted-foreground"
        >
          {text}
        </p>
      </li>
    )
  }
  return (
    <li
      id={`msg-${m.id}`}
      className={cn("flex items-end gap-2", mine && "justify-end", joinedAbove ? "mt-0.5" : "mt-3")}
    >
      {!mine && isGroup && (
        <UserAvatar
          src={m.sender?.avatarUrl}
          name={m.sender?.displayName}
          alt=""
          size={28}
          className={cn(joinedBelow && "invisible")}
        />
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col", mine ? "items-end" : "items-start")}>
        {isGroup && !mine && !joinedAbove && (
          <span className="mb-1 ml-1 text-caption text-muted-foreground">{firstName(m.sender?.displayName ?? "")}</span>
        )}
        <ChatBubble
          message={m}
          mine={mine}
          meId={meId}
          animate={live}
          showMeta={!joinedBelow || !!p}
          status={status}
          seenLabel={seenLabel}
          seenBy={seenBy}
          handlers={
            p || m.removed
              ? undefined
              : {
                  reply: () => onAction("reply", m),
                  forward: m.type !== "intro" && m.type !== "story_reply" ? () => onAction("forward", m) : undefined,
                  edit: canEdit(m, meId) ? () => onAction("edit", m) : undefined,
                  unsend: canUnsend(m, meId) ? () => onAction("unsend", m) : undefined,
                  deleteForMe: () => onAction("deleteForMe", m),
                }
          }
          progress={p?.progress}
          localUrl={p?.previewUrl}
          onRetry={p ? () => onRetry(p) : undefined}
          onReact={p ? undefined : (e) => onReact(m, e)}
          onExpired={onExpired}
        />
      </div>
    </li>
  )
})

/** Compact header for a docked window: avatar, name (opens the full chat), minimise, close. */
function DockHeader({
  id,
  c,
  dock,
  typingNames = [],
}: {
  id: string
  c: ConversationResponse | undefined
  dock: DockControls
  typingNames?: string[]
}) {
  const { t } = useLocale()
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface pr-1 pl-2.5">
      <Link
        href={`/messages/${id}`}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-full py-1 pr-2 outline-none hover:bg-subtle focus-visible:shadow-focus"
        aria-label={
          c
            ? t({ en: `Open full chat with ${conversationTitle(c)}`, km: `បើកការជជែកពេញជាមួយ ${conversationTitle(c)}` })
            : undefined
        }
      >
        {c ? <ConversationAvatar c={c} size={32} /> : <Skeleton className="size-8 rounded-full" />}
        <span className="min-w-0">
          <span className="block truncate text-title-s">{c ? conversationTitle(c) : "…"}</span>
          {typingNames.length > 0 ? (
            <span className="block animate-fade-in truncate text-caption text-brand-text">
              {t({ en: "typing…", km: "កំពុងវាយ…" })}
            </span>
          ) : c?.type === "regular" && c.otherUserOnline ? (
            <span className="block truncate text-caption text-success">{t({ en: "Active now", km: "កំពុងសកម្ម" })}</span>
          ) : null}
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t({ en: "Minimise chat", km: "បង្រួមការជជែក" })}
        onClick={dock.onMinimize}
      >
        <Minus />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t({ en: "Close chat", km: "បិទការជជែក" })}
        onClick={dock.onClose}
      >
        <X />
      </Button>
    </header>
  )
}
