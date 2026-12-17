"use client"

/**
 * Comments for a post or a Clip (reused by Clips): newest-first list with infinite scroll,
 * replies on demand (oldest first), comment likes, delete (own comments, or any comment on your
 * own content), report, and an optimistic composer with reply mode. Sending shows the comment
 * right away in a "sending" state; failures roll back and give the text back.
 */
import { CommentsSkeleton } from "./page-skeletons"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { CornerDownRight, Ellipsis, Flag, Heart, Loader2, MessageCircleOff, Send, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useAuthGate, useIsGuest } from "@/components/guest/auth-gate"
import { ReportDialog } from "@/components/report/report-flow"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { RichText } from "@/components/shared/rich-text"
import { UserAvatar } from "@/components/shared/user-avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { api, errorMessage, hasCode } from "@/lib/api"
import { useSWRConfig } from "swr"

import { useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { newClientId, optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { compactNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import type { CommentResponse, MeResponse } from "@/types/api"

import { listKey } from "./feed-cache"
import { canDeleteComment, failSlowly, removedByDelete, replaceById, toggleCommentLike } from "./post-utils"

type Kind = "post" | "reel"
const MAX_TEXT = 1000
const PENDING = "pending-"

const fetchComments = (kind: Kind, id: string, cursor: string | null) =>
  kind === "post" ? api.posts.comments(id, { cursor, limit: 20 }) : api.reels.comments(id, { cursor, limit: 20 })

const sendComment = (kind: Kind, id: string, text: string, parentId?: string) =>
  kind === "post" ? api.posts.addComment(id, text, parentId) : api.reels.addComment(id, text, parentId)

function draftComment(me: MeResponse, text: string, parentId: string | null, isAuthor: boolean): CommentResponse {
  return {
    id: PENDING + newClientId(),
    author: { id: me.id, username: me.username, displayName: me.displayName, avatarUrl: me.avatarUrl },
    text,
    parentId,
    replyCount: 0,
    likeCount: 0,
    likedByMe: false,
    isMine: true,
    isAuthor,
    createdAt: new Date().toISOString(),
  }
}

export function CommentsPanel({
  kind,
  targetId,
  commentsEnabled = true,
  onCountChange,
  ownsContent = false,
  className,
}: {
  kind: "post" | "reel"
  targetId: string
  commentsEnabled?: boolean
  onCountChange?: (delta: number) => void
  /** The viewer owns the post/Clip, so they can delete any comment on it */
  ownsContent?: boolean
  className?: string
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const list = useCursorList<CommentResponse>(keys.comments(kind, targetId), (cursor) =>
    fetchComments(kind, targetId, cursor),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const [replyTo, setReplyTo] = useState<CommentResponse | null>(null)
  // Replies the viewer just wrote, shown under their parent before/while the replies list loads
  const [myReplies, setMyReplies] = useState<Record<string, CommentResponse[]>>({})
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({})
  const { mutate } = useSWRConfig()
  // Live: someone else commented while this panel is open → insert it (or its reply) in place
  const sending = useRef(0)
  const mine = useRef(new Set<string>())
  const [arrived, setArrived] = useState<Set<string>>(() => new Set())
  useRealtime("posts", (e) => {
    if (e.type !== "new_comment" || e.targetType !== kind || e.id !== targetId) return
    if (mine.current.has(e.commentId) || sending.current > 0) return
    if (e.parentId) {
      const parentId = e.parentId
      list.update((items) => items.map((c) => (c.id === parentId ? { ...c, replyCount: c.replyCount + 1 } : c)))
      onCountChange?.(1)
      // Only that thread, and only if it is open
      if (openReplies[parentId]) void mutate(listKey(keys.replies(parentId)))
      return
    }
    if (list.items.some((c) => c.id === e.commentId)) return
    fetchComments(kind, targetId, null)
      .then((page) => {
        const c = page.items.find((x) => x.id === e.commentId)
        if (!c || c.isMine) return
        setArrived((s) => new Set(s).add(c.id))
        list.update((items) => (items.some((x) => x.id === c.id) ? items : [c, ...items]))
        onCountChange?.(1)
      })
      .catch(() => {})
  })

  async function submit(text: string): Promise<boolean> {
    if (!me) return false
    const parent = replyTo
    const draft = draftComment(me, text, parent?.id ?? null, ownsContent)
    onCountChange?.(1)
    sending.current += 1
    if (parent) {
      setMyReplies((r) => ({ ...r, [parent.id]: [...(r[parent.id] ?? []), draft] }))
      setOpenReplies((o) => ({ ...o, [parent.id]: true }))
      list.update((items) => items.map((c) => (c.id === parent.id ? { ...c, replyCount: c.replyCount + 1 } : c)))
      setReplyTo(null)
    } else {
      list.update((items) => [draft, ...items])
    }
    try {
      const saved = await failSlowly(() => sendComment(kind, targetId, text, parent?.id))
      mine.current.add(saved.id)
      if (parent) {
        setMyReplies((r) => ({ ...r, [parent.id]: (r[parent.id] ?? []).map((c) => (c.id === draft.id ? saved : c)) }))
      } else {
        list.update((items) => items.map((c) => (c.id === draft.id ? saved : c)))
      }
      sending.current -= 1
      return true
    } catch (e) {
      sending.current -= 1
      onCountChange?.(-1)
      if (parent) {
        setMyReplies((r) => ({ ...r, [parent.id]: (r[parent.id] ?? []).filter((c) => c.id !== draft.id) }))
        list.update((items) =>
          items.map((c) => (c.id === parent.id ? { ...c, replyCount: Math.max(0, c.replyCount - 1) } : c)),
        )
        setReplyTo(parent)
      } else {
        list.update((items) => items.filter((c) => c.id !== draft.id))
      }
      if (!hasCode(e, "SESSION_ENDED", "ACCOUNT_SUSPENDED")) {
        toast.error(
          hasCode(e, "RULE_VIOLATION") && /turned off/i.test((e as Error).message)
            ? t({ en: "Comments are turned off", km: "មតិត្រូវបានបិទ" })
            : t({ en: "Couldn’t post your comment", km: "មិនអាចបង្ហោះមតិរបស់អ្នកបានទេ" }),
          { description: errorMessage(e, locale) },
        )
      }
      return false
    }
  }

  function onDeleted(c: CommentResponse) {
    onCountChange?.(-removedByDelete(c))
    if (c.parentId) {
      const pid = c.parentId
      setMyReplies((r) => ({ ...r, [pid]: (r[pid] ?? []).filter((x) => x.id !== c.id) }))
      list.update((items) => items.map((x) => (x.id === pid ? { ...x, replyCount: Math.max(0, x.replyCount - 1) } : x)))
    } else {
      list.update((items) => items.filter((x) => x.id !== c.id))
    }
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {list.isLoading ? (
        <CommentsSkeleton />
      ) : list.error && list.items.length === 0 ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <p lang={locale} className="animate-fade-in py-6 text-center text-body-m text-muted-foreground">
          {commentsEnabled
            ? t({ en: "No comments yet. Start the conversation.", km: "មិនទាន់មានមតិទេ។ ចាប់ផ្តើមការសន្ទនា។" })
            : t({ en: "Comments are turned off.", km: "មតិត្រូវបានបិទ។" })}
        </p>
      ) : (
        <ul className="flex flex-col gap-4" aria-label={t({ en: "Comments", km: "មតិ" })}>
          {list.items.map((c, i) => (
            <CommentItem
              key={c.id}
              comment={c}
              arrived={arrived.has(c.id)}
              ownsContent={ownsContent}
              style={staggerStyle(i, firstLoad)}
              onChange={(next) => list.update((items) => replaceById(items, next))}
              onDeleted={onDeleted}
              onReply={commentsEnabled ? setReplyTo : undefined}
            >
              {(c.replyCount > 0 || (myReplies[c.id]?.length ?? 0) > 0) && (
                <Replies
                  parent={c}
                  ownsContent={ownsContent}
                  open={!!openReplies[c.id]}
                  onOpen={() => setOpenReplies((o) => ({ ...o, [c.id]: true }))}
                  mine={myReplies[c.id] ?? []}
                  onDeleted={onDeleted}
                  onReply={commentsEnabled ? () => setReplyTo(c) : undefined}
                />
              )}
            </CommentItem>
          ))}
        </ul>
      )}
      <ListFooter list={list} skeleton={<CommentsSkeleton count={1} />} />
      {commentsEnabled ? (
        <CommentComposer
          me={me}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onSubmit={submit}
          name={kind === "post" ? "post" : "clip"}
        />
      ) : (
        <p
          lang={locale}
          className="flex items-center justify-center gap-2 rounded-full bg-subtle px-4 py-3 text-body-s text-muted-foreground"
        >
          <MessageCircleOff className="size-4" /> {t({ en: "Comments are turned off", km: "មតិត្រូវបានបិទ" })}
        </p>
      )}
    </div>
  )
}

function Replies({
  parent,
  ownsContent,
  open,
  onOpen,
  mine,
  onDeleted,
  onReply,
}: {
  parent: CommentResponse
  ownsContent: boolean
  open: boolean
  onOpen: () => void
  mine: CommentResponse[]
  onDeleted: (c: CommentResponse) => void
  onReply?: () => void
}) {
  const { t, locale } = useLocale()
  const isPending = parent.id.startsWith(PENDING)
  const list = useCursorList<CommentResponse>(open && !isPending ? keys.replies(parent.id) : null, (cursor) =>
    api.comments.replies(parent.id, { cursor, limit: 20 }),
  )
  const loadedIds = new Set(list.items.map((r) => r.id))
  const extra = mine.filter((r) => !loadedIds.has(r.id))
  const shown = [...list.items, ...extra]
  const hidden = Math.max(0, parent.replyCount - shown.length)

  return (
    <div className="mt-3 flex flex-col gap-3">
      {shown.length > 0 && (
        <ul className="flex flex-col gap-3">
          {shown.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              nested
              ownsContent={ownsContent}
              onChange={(next) => list.update((items) => replaceById(items, next))}
              onDeleted={(c) => {
                list.update((items) => items.filter((x) => x.id !== c.id))
                onDeleted(c)
              }}
              onReply={onReply ? () => onReply() : undefined}
            />
          ))}
        </ul>
      )}
      {list.error ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : (!open && hidden > 0) || list.hasMore ? (
        <button
          type="button"
          lang={locale}
          onClick={() => (open ? list.loadMore() : onOpen())}
          disabled={list.isLoadingMore}
          className="flex w-fit items-center gap-2 text-label-m text-muted-foreground outline-none hover:underline focus-visible:shadow-focus"
        >
          <CornerDownRight className="size-4" />
          {list.isLoadingMore && open ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            t(
              hidden > 0
                ? { en: `View ${hidden} ${hidden === 1 ? "reply" : "replies"}`, km: `មើលការឆ្លើយតប ${hidden}` }
                : { en: "View more replies", km: "មើលការឆ្លើយតបបន្ថែម" },
            )
          )}
        </button>
      ) : null}
    </div>
  )
}

function CommentItem({
  comment: c,
  nested = false,
  ownsContent,
  style,
  onChange,
  onDeleted,
  onReply,
  children,
  arrived = false,
}: {
  comment: CommentResponse
  nested?: boolean
  ownsContent: boolean
  style?: React.CSSProperties
  onChange: (c: CommentResponse) => void
  onDeleted: (c: CommentResponse) => void
  onReply?: (c: CommentResponse) => void
  children?: React.ReactNode
  /** Came in live from someone else: bubble in */
  arrived?: boolean
}) {
  const { t, locale } = useLocale()
  const gate = useAuthGate()
  const guest = useIsGuest()
  const [removing, setRemoving] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [local, setLocal] = useState(c)
  const [prev, setPrev] = useState(c)
  if (c !== prev) {
    setPrev(c)
    setLocal(c)
  }
  const pending = local.id.startsWith(PENDING)

  function set(next: CommentResponse) {
    setLocal(next)
    onChange(next)
  }

  async function like() {
    if (pending || gate({ action: "react" })) return
    const before = local
    const liked = !before.likedByMe
    await optimistic({
      apply: () => set(toggleCommentLike(before, liked)),
      rollback: () => set(before),
      request: () => failSlowly(() => (liked ? api.comments.like(before.id) : api.comments.unlike(before.id))),
      onSuccess: (res) => set({ ...before, likedByMe: res.liked, likeCount: res.likeCount }),
      failMessage: t({ en: "Couldn’t like this comment", km: "មិនអាចចូលចិត្តមតិនេះបានទេ" }),
      locale,
    })
  }

  async function remove() {
    setRemoving(true)
    try {
      await api.comments.remove(local.id)
      setTimeout(() => onDeleted(local), 240)
    } catch (e) {
      setRemoving(false)
      toast.error(t({ en: "Couldn’t delete the comment", km: "មិនអាចលុបមតិបានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  const canDelete = !pending && canDeleteComment(local, ownsContent)
  return (
    <li
      style={style}
      className={cn("collapsible", style && "animate-enter stagger", (pending || arrived) && "animate-bubble-in")}
      data-collapsed={removing}
    >
      <div className={cn("flex min-h-0 gap-3 overflow-hidden", nested && "ml-1")}>
        <Link
          href={`/u/${local.author.username}`}
          className="shrink-0 rounded-full outline-none focus-visible:shadow-focus"
          tabIndex={-1}
          aria-hidden="true"
        >
          <UserAvatar src={local.author.avatarUrl} alt="" size={nested ? 32 : 40} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="group/c flex items-start gap-1">
            <div
              className={cn(
                "min-w-0 rounded-[18px] rounded-tl-[6px] bg-subtle px-4 py-2.5 transition-opacity duration-standard",
                pending && "opacity-60",
              )}
            >
              <p className="flex flex-wrap items-center gap-x-2 text-title-s">
                <Link href={`/u/${local.author.username}`} className="hover:underline">
                  {local.author.displayName}
                </Link>
                {local.isAuthor && (
                  <span lang={locale} className="rounded-full bg-brand-soft px-2 py-px text-label-s text-on-soft">
                    {t({ en: "Author", km: "អ្នកបង្ហោះ" })}
                  </span>
                )}
              </p>
              <RichText text={local.text} className="text-body-m text-foreground" />
            </div>
            {!pending && !guest && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t({ en: "Comment options", km: "ជម្រើសមតិ" })}
                    className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-100 transition-opacity outline-none hover:bg-subtle focus-visible:opacity-100 focus-visible:shadow-focus md:opacity-0 md:group-hover/c:opacity-100 md:aria-expanded:opacity-100"
                  >
                    <Ellipsis className="size-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" lang={locale}>
                  {canDelete && (
                    <DropdownMenuItem variant="destructive" onSelect={remove}>
                      <Trash2 /> {t({ en: "Delete", km: "លុប" })}
                    </DropdownMenuItem>
                  )}
                  {!local.isMine && (
                    <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                      <Flag /> {t({ en: "Report", km: "រាយការណ៍" })}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          <div lang={locale} className="mt-1 flex items-center gap-4 px-2 text-label-s text-faint">
            {pending ? (
              <span className="flex items-center gap-1">
                <Loader2 className="size-3 animate-spin" /> {t({ en: "Sending…", km: "កំពុងផ្ញើ…" })}
              </span>
            ) : (
              <RelativeTime iso={local.createdAt} />
            )}
            <button
              type="button"
              onClick={like}
              disabled={pending}
              aria-pressed={local.likedByMe}
              className={cn(
                "flex press items-center gap-1 outline-none hover:underline focus-visible:shadow-focus",
                local.likedByMe && "text-brand-text",
              )}
            >
              <Heart
                key={String(local.likedByMe)}
                className={cn("size-3.5", local.likedByMe && "animate-pop fill-current")}
                aria-hidden="true"
              />
              {local.likeCount > 0 ? compactNumber(local.likeCount) : t({ en: "Like", km: "ចូលចិត្ត" })}
            </button>
            {onReply && !pending && (
              <button
                type="button"
                onClick={() => gate({ action: "comment" }) || onReply(local)}
                className="outline-none hover:underline focus-visible:shadow-focus"
              >
                {t({ en: "Reply", km: "ឆ្លើយតប" })}
              </button>
            )}
          </div>
          {children}
        </div>
      </div>
      {!local.isMine && !pending && (
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          target={{ type: "comment", id: local.id, label: local.author.displayName }}
        />
      )}
    </li>
  )
}

export function CommentComposer({
  me,
  replyTo,
  onCancelReply,
  onSubmit,
  name,
}: {
  me: MeResponse | null
  replyTo: CommentResponse | null
  onCancelReply: () => void
  onSubmit: (text: string) => Promise<boolean>
  name: "post" | "clip"
}) {
  const { t, locale } = useLocale()
  const gate = useAuthGate()
  const [text, setText] = useState("")
  const input = useRef<HTMLTextAreaElement>(null)

  // Starting a reply prefills "@username " (adjusting state during render, no effect needed)
  const [prevReply, setPrevReply] = useState(replyTo)
  if (replyTo !== prevReply) {
    setPrevReply(replyTo)
    if (replyTo) {
      const tag = `@${replyTo.author.username} `
      setText((v) => (v.startsWith(tag) ? v : tag + v))
    }
  }
  useEffect(() => {
    if (replyTo) input.current?.focus()
  }, [replyTo])

  async function send() {
    const value = text.trim()
    if (!value) return
    if (gate({ action: "comment" })) return
    setText("")
    const ok = await onSubmit(value)
    if (!ok) setText(value)
  }

  if (!me) {
    return (
      <button
        type="button"
        onClick={() => gate({ action: "comment" })}
        lang={locale}
        className="flex h-11 w-full items-center rounded-full border border-line bg-surface px-4 text-left text-body-m text-faint outline-none focus-visible:shadow-focus"
      >
        {t({ en: "Log in to add a comment…", km: "ចូលដើម្បីបញ្ចេញមតិ…" })}
      </button>
    )
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      {replyTo && (
        <p lang={locale} className="flex animate-fade-in items-center gap-2 pl-12 text-label-s text-muted-foreground">
          <CornerDownRight className="size-3.5" />
          {t({ en: `Replying to ${replyTo.author.displayName}`, km: `ឆ្លើយតបទៅ ${replyTo.author.displayName}` })}
          <button
            type="button"
            onClick={() => {
              onCancelReply()
              setText((v) => v.replace(new RegExp(`^@${replyTo.author.username} `), ""))
            }}
            aria-label={t({ en: "Cancel reply", km: "បោះបង់ការឆ្លើយតប" })}
            className="rounded-full p-0.5 hover:bg-subtle"
          >
            <X className="size-3.5" />
          </button>
        </p>
      )}
      <div className="flex items-end gap-2">
        <UserAvatar src={me.avatarUrl} alt="" size={36} />
        <label className="flex min-h-11 flex-1 items-end gap-2 rounded-[22px] border border-line bg-surface py-1.5 pr-1.5 pl-4 transition-shadow focus-within:border-primary focus-within:shadow-focus">
          <span className="sr-only">{t({ en: "Add a comment", km: "បញ្ចេញមតិ" })}</span>
          <textarea
            ref={input}
            value={text}
            maxLength={MAX_TEXT}
            rows={1}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send()
              }
              if (e.key === "Escape" && replyTo) onCancelReply()
            }}
            lang={/[ក-៿]/.test(text) ? "km" : undefined}
            placeholder={
              name === "post"
                ? t({ en: "Add a comment…", km: "បញ្ចេញមតិ…" })
                : t({ en: "Comment on this clip…", km: "បញ្ចេញមតិលើក្លីបនេះ…" })
            }
            className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none bg-transparent py-1.5 text-body-m outline-none placeholder:text-faint"
          />
          <button
            type="submit"
            aria-label={t({ en: "Post comment", km: "បង្ហោះមតិ" })}
            disabled={!text.trim()}
            className="flex size-8 shrink-0 press items-center justify-center rounded-full bg-primary text-white transition-opacity duration-micro disabled:opacity-40"
          >
            <Send className="size-4" />
          </button>
        </label>
      </div>
    </form>
  )
}
