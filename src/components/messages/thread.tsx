"use client"

/**
 * Chat thread: GET /conversations/{id} + GET /conversations/{id}/messages (newest first, cursor
 * paging upward with the scroll position kept), optimistic sends (text / photo / voice) with
 * clientMessageId, live messages + typing + receipts + reactions via ChatLive → SWR cache,
 * read state over STOMP (REST fallback) while the thread is visible.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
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
  Send,
  ShieldCheck,
} from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, useFirstLoad } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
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
  dropConversation,
  distributeConversation,
  markConversationRead,
  patchConversation,
  sendPending,
  forgetConversation,
  isGoneError,
} from "./chat-live"
import { prefersReducedMotion } from "./chat-motion"
import { openThreads, pending, useGone, usePending, useReceipts, useTyping, type PendingMessage } from "./chat-store"
import {
  applyReaction,
  conversationTitle,
  dayKey,
  dayLabel,
  firstName,
  lastSeenMessageId,
  MAX_MESSAGE,
  sameRun,
  systemText,
  upsertMessage,
} from "./chat-utils"
import { ConversationAvatar, MESSAGE_PAGE, TypingDots } from "./conversation-list"

const VoiceRecorder = dynamic(() => import("./voice-recorder"), {
  ssr: false,
  loading: () => <div className="h-11 flex-1 animate-pulse rounded-full bg-subtle" />,
})

type Row =
  | { kind: "message"; m: MessageResponse; status: BubbleStatus; pending?: PendingMessage }
  | { kind: "day"; key: string; iso: string }

export function Thread({ id }: { id: string }) {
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

  // ── Rows (oldest first) ─────────────────────────────────────────
  const confirmed = list.items
  const seenId = !isGroup && c?.otherUser ? lastSeenMessageId(confirmed, me.id, receipts[c.otherUser.id]) : null
  const groupSeen = useMemo(() => {
    if (!isGroup) return null
    const mine = confirmed.find((m) => m.senderId === me.id && m.type !== "system")
    if (!mine) return null
    const n = Object.entries(receipts).filter(
      ([uid, iso]) => uid !== me.id && Date.parse(iso) >= Date.parse(mine.createdAt),
    ).length
    return n ? { id: mine.id, n } : null
  }, [isGroup, confirmed, receipts, me.id])
  const newestMineId = confirmed.find((m) => m.senderId === me.id && m.type !== "system")?.id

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
      out.push({
        kind: "message",
        m,
        pending: p,
        status: p ? p.status : m.id === newestMineId ? "sent" : null,
      })
    }
    return out
  }, [confirmed, pendings, me, newestMineId])

  // ── Scrolling: start at the bottom, keep position when older pages load, follow new messages ──
  const scroller = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)
  const [showJump, setShowJump] = useState(false)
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
      el.scrollTop = el.scrollHeight // first paint: bottom, no animation
    } else if (p.oldest && oldest !== p.oldest && newest === p.newest) {
      el.scrollTop += el.scrollHeight - p.height // older history above: keep the reader's place
    } else if (newest !== p.newest && (atBottom.current || newestRow?.m.senderId === me.id)) {
      el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" })
    } else if (newest !== p.newest) {
      setShowJump(true)
    }
    prev.current = { oldest, newest, height: el.scrollHeight }
  }, [oldest, newest, newestRow, me.id])

  // Typing dots appearing at the bottom: stay pinned if we were at the bottom
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && atBottom.current) el.scrollTop = el.scrollHeight
  }, [typing.length])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    if (atBottom.current) setShowJump(false)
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
      <div className="flex h-dvh min-w-0 flex-1 flex-col">
        <BackBar />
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
    <div className="flex h-dvh min-w-0 flex-1">
      <section
        aria-label={
          c ? t({ en: `Chat with ${conversationTitle(c)}`, km: `ជជែកជាមួយ ${conversationTitle(c)}` }) : undefined
        }
        className="flex min-w-0 flex-1 flex-col bg-background"
      >
        <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-5">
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
                aria-label={t({ en: "Chat info", km: "ព័ត៌មានការជជែក" })}
                aria-pressed={infoOpen}
                onClick={() => setInfoOpen((o) => !o)}
              >
                <Info />
              </Button>
            </>
          ) : (
            <div className="flex flex-1 items-center gap-3" aria-busy="true">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-3.5 w-32 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-full" />
              </div>
            </div>
          )}
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={scroller}
            onScroll={onScroll}
            className="h-full overflow-y-auto px-3 py-5 [overflow-anchor:none] md:px-6"
            aria-live="polite"
            aria-relevant="additions"
          >
            <div ref={topRef} className="flex min-h-6 justify-center">
              {list.hasMore && (
                <Loader2
                  className="size-5 animate-spin text-faint"
                  aria-label={t({ en: "Loading earlier messages", km: "កំពុងផ្ទុកសារមុនៗ" })}
                />
              )}
            </div>
            {list.isLoading ? (
              <ThreadSkeleton />
            ) : list.error && confirmed.length === 0 ? (
              <InlineError className="mx-auto max-w-md" error={list.error} onRetry={() => void list.refresh()} />
            ) : (
              <ol className="mx-auto flex max-w-[760px] flex-col">
                {rows.length === 0 && c && <ThreadIntro c={c} />}
                {rows.map((r, i) => {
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
                  const before = rows[i - 1]?.kind === "message" ? (rows[i - 1] as { m: MessageResponse }).m : undefined
                  const after = rows[i + 1]?.kind === "message" ? (rows[i + 1] as { m: MessageResponse }).m : undefined
                  const mine = m.senderId === me.id
                  const joinedAbove = sameRun(before, m)
                  const joinedBelow = sameRun(m, after)
                  const live = !firstPaint && (!!r.pending || i >= rows.length - 3)
                  if (m.type === "system") {
                    const text = t(systemText(m, me.id))
                    return (
                      <li key={m.id} className={cn("my-2 flex justify-center", live && "animate-fade-in")}>
                        <p
                          lang={hasKhmer(text) ? "km" : undefined}
                          className="rounded-full bg-subtle px-3 py-1 text-center text-caption text-muted-foreground"
                        >
                          {text}
                        </p>
                      </li>
                    )
                  }
                  const seenLabel =
                    m.id === seenId
                      ? t({ en: "Seen", km: "បានឃើញ" })
                      : groupSeen?.id === m.id
                        ? t({ en: `Seen by ${groupSeen.n}`, km: `បានឃើញដោយ ${groupSeen.n}` })
                        : undefined
                  return (
                    <li
                      key={r.pending ? r.pending.clientMessageId : (m.clientMessageId ?? m.id)}
                      className={cn("flex items-end gap-2", mine && "justify-end", joinedAbove ? "mt-0.5" : "mt-3")}
                    >
                      {!mine && isGroup && (
                        <UserAvatar
                          src={m.sender?.avatarUrl}
                          alt=""
                          size={28}
                          className={cn(joinedBelow && "invisible")}
                        />
                      )}
                      <div className={cn("flex min-w-0 flex-1 flex-col", mine ? "items-end" : "items-start")}>
                        {isGroup && !mine && !joinedAbove && (
                          <span className="mb-1 ml-1 text-caption text-muted-foreground">
                            {firstName(m.sender?.displayName ?? "")}
                          </span>
                        )}
                        <ChatBubble
                          message={m}
                          mine={mine}
                          meId={me.id}
                          animate={!!live}
                          showMeta={!joinedBelow || !!r.pending}
                          status={seenLabel ? null : r.status}
                          seenLabel={seenLabel}
                          progress={r.pending?.progress}
                          localUrl={r.pending?.previewUrl}
                          onRetry={r.pending ? () => retry(r.pending!) : undefined}
                          onReact={r.pending ? undefined : (e) => void react(m, e)}
                          onExpired={() => void list.refresh()}
                        />
                      </div>
                    </li>
                  )
                })}
                {typing.length > 0 && (
                  <li
                    className="mt-3 flex animate-bubble-in items-end gap-2"
                    aria-label={t({ en: "typing", km: "កំពុងវាយ" })}
                  >
                    {c && (
                      <UserAvatar
                        src={
                          c.otherUser?.avatarUrl ?? confirmed.find((m) => m.senderId === typing[0])?.sender?.avatarUrl
                        }
                        alt=""
                        size={28}
                      />
                    )}
                    <span className="flex h-9 items-center rounded-[18px] rounded-bl-[6px] border border-line bg-bubble-received px-3.5 text-faint">
                      <TypingDots />
                    </span>
                  </li>
                )}
              </ol>
            )}
          </div>
          {showJump && (
            <button
              type="button"
              onClick={() => {
                scroller.current?.scrollTo({
                  top: scroller.current.scrollHeight,
                  behavior: prefersReducedMotion() ? "auto" : "smooth",
                })
                setShowJump(false)
              }}
              className="absolute bottom-4 left-1/2 flex h-9 -translate-x-1/2 press animate-scale-in items-center gap-1.5 rounded-full bg-primary px-4 text-label-s text-white shadow-lg outline-none focus-visible:shadow-focus"
            >
              <ArrowDown className="size-4" /> {t({ en: "New messages", km: "សារថ្មី" })}
            </button>
          )}
        </div>

        {c?.isRequest && <RequestBanner c={c} />}
        {c && <Composer c={c} onSend={enqueue} />}
      </section>

      {c && infoOpen && wide && (
        <aside
          aria-label={t({ en: "Chat info", km: "ព័ត៌មានការជជែក" })}
          className="hidden w-[320px] shrink-0 animate-fade-in overflow-y-auto border-l border-line bg-surface p-5 xl:block"
        >
          <ChatInfo c={c} onClose={() => setInfoOpen(false)} />
        </aside>
      )}
      {c && !wide && (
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

function Composer({
  c,
  onSend,
}: {
  c: ConversationResponse
  onSend: (p: Omit<PendingMessage, "clientMessageId" | "conversationId" | "status" | "createdAt">) => void
}) {
  const { t } = useLocale()
  const [text, setText] = useState("")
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

  function submit(e?: React.FormEvent) {
    e?.preventDefault()
    const value = text.trim()
    if (!value) return
    onSend({ type: "text", text: value })
    setText("")
    typing.stop()
    area.current?.focus()
  }

  return (
    <form
      onSubmit={submit}
      className="flex shrink-0 items-end gap-1 border-t border-line bg-surface px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-5"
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
              placeholder={t({ en: "Write a message…", km: "សរសេរសារ…" })}
              className={cn(
                "max-h-[140px] min-w-0 flex-1 resize-none bg-transparent py-1 outline-none placeholder:text-faint",
                km ? "font-khmer text-km-body" : "text-body-m",
              )}
            />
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
  )
}

function ThreadSkeleton() {
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-4" aria-busy="true">
      {[
        ["start", "w-48"],
        ["start", "w-64"],
        ["end", "w-40"],
        ["start", "w-56"],
        ["end", "w-72"],
        ["end", "w-32"],
      ].map(([side, w], i) => (
        <Skeleton key={i} className={cn("h-11 rounded-[20px]", w, side === "end" ? "self-end" : "self-start")} />
      ))}
    </div>
  )
}
