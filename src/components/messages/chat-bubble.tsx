"use client"

/**
 * One chat message, rendered from MessageResponse (text, intro, story reply, image, voice,
 * shared post / clip, system). Pops in when it appears; reactions + statuses below it.
 * Kept exported as ChatBubble (the landing page uses it).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  Check,
  CheckCheck,
  Copy,
  Flag,
  Forward,
  Heart,
  Loader2,
  Pause,
  Pencil,
  Play,
  Reply,
  RotateCcw,
  SmilePlus,
  SquarePlay,
  Trash2,
  Undo2,
} from "lucide-react"
import { toast } from "sonner"

import { ReportDialog } from "@/components/report/report-flow"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { bubbleTime, duration, hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { LinkPreviewResponse, MessageResponse, ReplyPreviewResponse } from "@/types/api"

import { CHAT_REACTIONS, groupReactions } from "./chat-utils"

export type BubbleStatus = "sending" | "failed" | "sent" | "delivered" | "seen" | null

/** Actions the thread wires in (each appears only when the message allows it) */
export interface BubbleHandlers {
  reply?: () => void
  forward?: () => void
  edit?: () => void
  unsend?: () => void
  deleteForMe?: () => void
}

export function ChatBubble({
  message,
  mine,
  showMeta = true,
  className,
  meId,
  status = null,
  seenLabel,
  seenBy,
  handlers,
  progress,
  localUrl,
  onRetry,
  onReact,
  onExpired,
  animate = false,
}: {
  message: MessageResponse
  mine: boolean
  showMeta?: boolean
  className?: string
  meId?: string
  status?: BubbleStatus
  /** e.g. "Seen" / "Seen by 3" */
  seenLabel?: string
  /** Readers shown as tiny avatars next to "Seen" (groups: up to 3) */
  seenBy?: { id: string; avatarUrl: string | null; name: string }[]
  handlers?: BubbleHandlers
  /** 0..1 upload progress for an optimistic photo / voice note */
  progress?: number
  /** Local object URL shown before the upload finished */
  localUrl?: string
  onRetry?: () => void
  /** Toggle my reaction (null = remove) */
  onReact?: (emoji: string | null) => void
  onExpired?: () => void
  animate?: boolean
}) {
  const { t, locale } = useLocale()
  const text = message.text ?? ""
  const km = hasKhmer(text)
  const myReaction = message.reactions.find((r) => r.userId === meId)?.emoji ?? null
  const groups = groupReactions(message, meId)
  // b909494: reply / forward / edit / unsend / link preview
  const unsent = !!message.removed
  const canReact = !!onReact && status !== "sending" && status !== "failed" && !unsent
  const [reportOpen, setReportOpen] = useState(false)
  const actions: BubbleAction[] = []
  const h = unsent ? {} : (handlers ?? {})
  if (h.reply) actions.push({ key: "reply", icon: Reply, label: t({ en: "Reply", km: "ឆ្លើយតប" }), onSelect: h.reply })
  if (h.forward) {
    actions.push({ key: "forward", icon: Forward, label: t({ en: "Forward", km: "បញ្ជូនបន្ត" }), onSelect: h.forward })
  }
  if (text && !unsent) {
    actions.push({
      key: "copy",
      icon: Copy,
      label: t({ en: "Copy", km: "ចម្លង" }),
      onSelect: () =>
        void navigator.clipboard?.writeText(text).then(
          () => toast.success(t({ en: "Copied", km: "បានចម្លង" })),
          () => {},
        ),
    })
  }
  if (h.edit) actions.push({ key: "edit", icon: Pencil, label: t({ en: "Edit", km: "កែ" }), onSelect: h.edit })
  if (h.unsend) {
    actions.push({
      key: "unsend",
      icon: Undo2,
      label: t({ en: "Unsend for everyone", km: "ដកសម្រាប់គ្រប់គ្នា" }),
      danger: true,
      onSelect: h.unsend,
    })
  }
  if (handlers?.deleteForMe) {
    actions.push({
      key: "delete",
      icon: Trash2,
      label: t({ en: "Delete for me", km: "លុបសម្រាប់ខ្ញុំ" }),
      danger: true,
      onSelect: handlers.deleteForMe,
    })
  }
  if (!mine && !unsent) {
    actions.push({
      key: "report",
      icon: Flag,
      label: t({ en: "Report", km: "រាយការណ៍" }),
      danger: true,
      onSelect: () => setReportOpen(true),
    })
  }

  const base = cn(
    "max-w-full rounded-[20px]",
    mine
      ? "rounded-br-[6px] bg-bubble-sent text-bubble-on-sent"
      : "rounded-bl-[6px] border border-line bg-bubble-received text-bubble-on-received",
  )
  const textEl = text && (
    <p
      lang={km ? "km" : undefined}
      className={cn("px-3.5 py-2.5 break-words whitespace-pre-wrap", km ? "font-khmer text-km-body" : "text-body-m")}
    >
      {text}
    </p>
  )

  let body: React.ReactNode
  switch (unsent ? "unsent" : message.type) {
    case "unsent":
      body = (
        <p className="rounded-[20px] border border-dashed border-line px-3.5 py-2 text-body-s text-faint italic">
          {mine
            ? t({ en: "You unsent a message", km: "អ្នកបានដកសារមួយ" })
            : t({ en: "Message unsent", km: "សារត្រូវបានដក" })}
        </p>
      )
      break
    case "image":
      body = (
        <ImageBody
          url={localUrl ?? message.media?.url ?? null}
          width={message.media?.width}
          height={message.media?.height}
          mine={mine}
          progress={status === "sending" ? progress : undefined}
          onExpired={localUrl ? undefined : onExpired}
          alt={t({ en: "Photo", km: "រូបថត" })}
        />
      )
      break
    case "voice":
      body = (
        <VoiceBody
          url={localUrl ?? message.media?.url ?? null}
          durationMs={message.media?.durationMs ?? null}
          mine={mine}
          className={base}
          onExpired={localUrl ? undefined : onExpired}
        />
      )
      break
    case "shared_post":
      body = message.sharedPostId ? <SharedPost id={message.sharedPostId} /> : null
      break
    case "shared_reel":
      body = message.sharedReelId ? <SharedReel id={message.sharedReelId} /> : null
      break
    case "story_reply":
      body = (
        <div className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
          <span className="mb-1 px-1 text-caption text-faint">
            {mine
              ? t({ en: "You replied to their story", km: "អ្នកបានឆ្លើយតបរឿងរបស់គេ" })
              : t({ en: "Replied to your story", km: "បានឆ្លើយតបរឿងរបស់អ្នក" })}
          </span>
          <div className={cn(base, mine ? "border-r-4 border-white/40" : "border-l-4 border-l-primary")}>{textEl}</div>
        </div>
      )
      break
    case "intro":
      body = (
        <div className="max-w-full rounded-[20px] border border-pink/40 bg-pink/10 text-foreground">
          <span className="flex items-center gap-1.5 px-3.5 pt-2.5 text-label-s text-pink">
            <Heart className="size-3.5 fill-current" /> {t({ en: "Sneh intro", km: "ការណែនាំខ្លួនស្នេហ៍" })}
          </span>
          {textEl}
        </div>
      )
      break
    case "system":
      return (
        <p className="self-center rounded-full bg-subtle px-3 py-1 text-center text-caption text-muted-foreground">
          {text}
        </p>
      )
    default:
      body = (
        <div className={base}>
          {textEl}
          {message.linkPreview && <LinkPreview preview={message.linkPreview} mine={mine} />}
        </div>
      )
  }

  return (
    <div
      className={cn(
        "group/bubble flex max-w-[min(440px,82%)] flex-col gap-1",
        mine ? "items-end self-end" : "items-start",
        animate && "animate-bubble-in",
        mine ? "origin-bottom-right" : "origin-bottom-left",
        className,
      )}
    >
      {message.forwarded && !unsent && (
        <span className="flex items-center gap-1 px-1 text-caption text-faint">
          <Forward className="size-3" /> {t({ en: "Forwarded", km: "បានបញ្ជូនបន្ត" })}
        </span>
      )}
      {message.replyTo && !unsent && <ReplyQuote reply={message.replyTo} mine={mine} />}
      <ReactPicker enabled={canReact} mine={mine} current={myReaction} onPick={(e) => onReact?.(e)} actions={actions}>
        <div
          className={cn(
            "min-w-0 select-none [-webkit-touch-callout:none] md:select-auto",
            status === "sending" && "opacity-80",
            status === "failed" && "opacity-60",
          )}
          onDoubleClick={canReact ? () => onReact?.(myReaction === "💜" ? null : "💜") : undefined}
        >
          {body}
        </div>
      </ReactPicker>

      {groups.length > 0 && (
        <div className={cn("-mt-2.5 flex gap-1 px-2", mine ? "justify-end" : "justify-start")}>
          {groups.map((g) => (
            <button
              key={g.emoji}
              type="button"
              disabled={!onReact}
              onClick={() => onReact?.(g.mine ? null : g.emoji)}
              aria-pressed={g.mine}
              aria-label={`${g.emoji} ${g.count}`}
              className={cn(
                "flex h-6 press animate-pop items-center gap-0.5 rounded-full border bg-surface px-1.5 text-[13px] shadow-xs outline-none focus-visible:shadow-focus",
                g.mine ? "border-primary" : "border-line",
              )}
            >
              {g.emoji}
              {g.count > 1 && <span className="text-label-s text-muted-foreground tabular-nums">{g.count}</span>}
            </button>
          ))}
        </div>
      )}

      {/* Status line: fixed height, so sending → sent → delivered → seen only cross-fades inside it.
          No height animation (that re-lays out the whole list every frame on phones). */}
      {(showMeta || status === "failed" || status === "sending" || !!seenLabel) && (
        <div className={cn("flex w-full", mine ? "justify-end" : "justify-start")}>
          <span className="flex h-5 items-center gap-1 px-1 text-caption whitespace-nowrap text-faint">
            <time dateTime={message.createdAt}>{bubbleTime(message.createdAt, locale)}</time>
            {message.edited && !unsent && <span>· {t({ en: "Edited", km: "បានកែ" })}</span>}
            {status === "sending" && (
              <span className="flex animate-fade-in items-center gap-1">
                · <Loader2 className="size-3 animate-spin" /> {t({ en: "Sending…", km: "កំពុងផ្ញើ…" })}
              </span>
            )}
            {status === "failed" && (
              <span className="flex animate-fade-in items-center gap-1 text-danger">
                <AlertCircle className="size-3.5" /> {t({ en: "Not sent", km: "មិនបានផ្ញើ" })}
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="ml-1 flex items-center gap-1 rounded-full px-1.5 font-semibold text-brand-text outline-none hover:underline focus-visible:shadow-focus"
                  >
                    <RotateCcw className="size-3" /> {t({ en: "Retry", km: "ព្យាយាមម្តងទៀត" })}
                  </button>
                )}
              </span>
            )}
            {status === "sent" && !seenLabel && (
              <span className="flex animate-fade-in items-center" aria-label={t({ en: "Sent", km: "បានផ្ញើ" })}>
                · <Check className="ml-1 size-3.5" />
              </span>
            )}
            {status === "delivered" && !seenLabel && (
              <span className="flex animate-fade-in items-center" aria-label={t({ en: "Delivered", km: "បានទទួល" })}>
                · <CheckCheck className="ml-1 size-3.5" />
              </span>
            )}
            {seenLabel && (
              <span className="flex animate-fade-in items-center gap-1 font-medium text-brand-text">
                ·
                {seenBy?.length ? (
                  <span className="flex" aria-label={seenLabel} title={seenBy.map((u) => u.name).join(", ")}>
                    {seenBy.slice(0, 3).map((u, i) => (
                      <UserAvatar
                        key={u.id}
                        src={u.avatarUrl}
                        name={u.name}
                        alt=""
                        size={14}
                        className={cn("ring-1 ring-surface", i > 0 && "-ml-1")}
                      />
                    ))}
                  </span>
                ) : (
                  <CheckCheck className="size-3.5" aria-label={seenLabel} />
                )}
              </span>
            )}
          </span>
        </div>
      )}
      {reportOpen && (
        <ReportDialog
          target={{ type: "message", id: message.id, label: message.sender?.displayName }}
          open={reportOpen}
          onOpenChange={setReportOpen}
        />
      )}
    </div>
  )
}

interface BubbleAction {
  key: string
  icon: typeof Copy
  label: string
  danger?: boolean
  onSelect: () => void
}

/** Quoted message above a reply; tap jumps to the original (rows carry id="msg-<id>") */
function ReplyQuote({ reply, mine }: { reply: ReplyPreviewResponse; mine: boolean }) {
  const { t } = useLocale()
  return (
    <button
      type="button"
      onClick={() => {
        const el = document.getElementById(`msg-${reply.id}`)
        if (!el || reply.unavailable) return
        el.scrollIntoView({ block: "center", behavior: "smooth" })
        el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 600, easing: "ease-out" })
      }}
      className={cn(
        "-mb-2 max-w-full rounded-[16px] border-l-[3px] border-primary bg-subtle px-3 pt-1.5 pb-3 text-left text-body-s text-muted-foreground outline-none focus-visible:shadow-focus",
        mine ? "self-end" : "self-start",
      )}
    >
      <span className="block text-label-s text-foreground">{reply.senderName ?? t({ en: "Reply", km: "ឆ្លើយតប" })}</span>
      <span className={cn("line-clamp-2 break-words", reply.unavailable && "italic")}>
        {reply.unavailable
          ? t({ en: "Message unavailable", km: "សារមិនមានទៀតទេ" })
          : (reply.text ??
            (reply.type === "image"
              ? t({ en: "Photo", km: "រូបថត" })
              : reply.type === "voice"
                ? t({ en: "Voice message", km: "សារជាសំឡេង" })
                : t({ en: "Message", km: "សារ" })))}
      </span>
    </button>
  )
}

/** One menu request: where to anchor it and what it offers */
interface MenuRequest {
  anchor: HTMLElement
  mine: boolean
  current: string | null
  onPick: (emoji: string | null) => void
  actions: BubbleAction[]
}

const BubbleMenuContext = createContext<((r: MenuRequest) => void) | null>(null)

/**
 * ONE reaction + action menu per thread (not one Radix popover per bubble: each popper anchor
 * re-renders its bubble on mount, which made opening a chat and sending visibly slower).
 * Bubbles only register a button + long-press; the host anchors the popover to that bubble.
 */
export function BubbleMenuHost({ children }: { children: React.ReactNode }) {
  const { t } = useLocale()
  const [req, setReq] = useState<MenuRequest | null>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const open = useCallback((r: MenuRequest) => {
    anchorRef.current = r.anchor
    setReq(r)
  }, [])
  const close = () => setReq(null)
  return (
    <BubbleMenuContext value={open}>
      {children}
      <Popover open={!!req} onOpenChange={(o) => !o && close()}>
        <PopoverAnchor virtualRef={anchorRef as React.RefObject<HTMLElement>} />
        {req && (
          <PopoverContent side="top" align={req.mine ? "end" : "start"} className="w-auto rounded-[22px] p-1">
            <div className="flex gap-0.5" role="group" aria-label={t({ en: "Reactions", km: "ប្រតិកម្ម" })}>
              {CHAT_REACTIONS.map((e, i) => (
                <button
                  key={e}
                  type="button"
                  aria-pressed={req.current === e}
                  onClick={() => {
                    req.onPick(req.current === e ? null : e)
                    close()
                  }}
                  style={{ "--i": i } as React.CSSProperties}
                  className={cn(
                    "flex size-10 press animate-scale-in items-center justify-center rounded-full text-[22px] outline-none stagger hover:bg-subtle focus-visible:shadow-focus",
                    req.current === e && "bg-brand-soft",
                  )}
                >
                  {e}
                </button>
              ))}
            </div>
            {req.actions.length > 0 && (
              <div className="mt-1 flex flex-col border-t border-line pt-1" role="menu">
                {req.actions.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close()
                      a.onSelect()
                    }}
                    className={cn(
                      "flex h-10 items-center gap-2.5 rounded-[14px] px-3 text-label-m outline-none hover:bg-subtle focus-visible:shadow-focus max-md:h-11",
                      a.danger && "text-danger",
                    )}
                  >
                    <a.icon className="size-4" /> {a.label}
                  </button>
                ))}
              </div>
            )}
          </PopoverContent>
        )}
      </Popover>
    </BubbleMenuContext>
  )
}

/**
 * The bubble side of the menu: a hover / focus button (hover-capable devices) and long-press on touch.
 * Without a BubbleMenuHost (e.g. the landing page) nothing opens.
 */
function ReactPicker({
  enabled,
  mine,
  current,
  onPick,
  actions = [],
  children,
}: {
  enabled: boolean
  mine: boolean
  current: string | null
  onPick: (emoji: string | null) => void
  actions?: BubbleAction[]
  children: React.ReactNode
}) {
  const { t } = useLocale()
  const openMenu = useContext(BubbleMenuContext)
  const rowRef = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cancel = () => clearTimeout(timer.current)
  const show = () => {
    if (rowRef.current && openMenu) openMenu({ anchor: rowRef.current, mine, current, onPick, actions })
  }
  const active = enabled && !!openMenu
  const longPress: React.HTMLAttributes<HTMLDivElement> = active
    ? {
        onPointerDown: (e) => {
          if (e.pointerType !== "touch") return
          cancel()
          timer.current = setTimeout(() => {
            navigator.vibrate?.(10)
            show()
          }, 450)
        },
        onPointerUp: cancel,
        onPointerMove: cancel,
        onPointerCancel: cancel,
        onContextMenu: (e) => {
          // long-press on touch opens our menu instead of the system one
          if (window.matchMedia("(hover: none)").matches) e.preventDefault()
        },
      }
    : {}
  return (
    <div ref={rowRef} className={cn("relative flex max-w-full items-center gap-1", mine && "flex-row-reverse")}>
      <div className="min-w-0 select-none [-webkit-touch-callout:none] md:select-auto" {...longPress}>
        {children}
      </div>
      {active && (
        <button
          type="button"
          onClick={show}
          aria-haspopup="menu"
          aria-label={t({ en: "React and more", km: "ប្រតិកម្ម និងច្រើនទៀត" })}
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity duration-micro outline-none group-hover/bubble:opacity-100 hover:bg-subtle focus-visible:opacity-100 focus-visible:shadow-focus [@media(hover:none)]:hidden"
        >
          <SmilePlus className="size-4" />
        </button>
      )}
    </div>
  )
}

function ImageBody({
  url,
  width,
  height,
  mine,
  progress,
  onExpired,
  alt,
}: {
  url: string | null
  width?: number | null
  height?: number | null
  mine: boolean
  progress?: number
  onExpired?: () => void
  alt: string
}) {
  const ratio = width && height ? Math.min(Math.max(width / height, 0.6), 1.8) : 0.8
  return (
    <div
      className={cn(
        "relative w-[240px] max-w-full overflow-hidden rounded-[20px] border-[3px] bg-subtle",
        mine ? "rounded-br-[6px] border-bubble-sent" : "rounded-bl-[6px] border-line",
      )}
      style={{ aspectRatio: ratio }}
    >
      {url?.startsWith("blob:") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} className="absolute inset-0 size-full object-cover" />
      ) : (
        <RemoteImage src={url} alt={alt} fill sizes="240px" className="object-cover" onExpired={onExpired} priority />
      )}
      {progress !== undefined && (
        <span className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-black/30">
          <span
            className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
            style={{ transform: `scaleX(${Math.max(0.05, progress)})` }}
          />
        </span>
      )}
    </div>
  )
}

function VoiceBody({
  url,
  durationMs,
  mine,
  className,
  onExpired,
}: {
  url: string | null
  durationMs: number | null
  mine: boolean
  className: string
  onExpired?: () => void
}) {
  const { t } = useLocale()
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [total, setTotal] = useState(durationMs ?? 0)

  useEffect(() => {
    const a = audio.current
    if (!a) return
    const tick = () => setPos(a.currentTime * 1000)
    const meta = () => Number.isFinite(a.duration) && setTotal(a.duration * 1000)
    const end = () => {
      setPlaying(false)
      setPos(0)
    }
    a.addEventListener("timeupdate", tick)
    a.addEventListener("loadedmetadata", meta)
    a.addEventListener("ended", end)
    return () => {
      a.removeEventListener("timeupdate", tick)
      a.removeEventListener("loadedmetadata", meta)
      a.removeEventListener("ended", end)
    }
  }, [])

  function toggle() {
    const a = audio.current
    if (!a || !url) return
    if (a.paused) {
      void a.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      )
    } else {
      a.pause()
      setPlaying(false)
    }
  }

  const fraction = total ? Math.min(1, pos / total) : 0
  return (
    <div className={cn(className, "flex w-[220px] items-center gap-2.5 py-2 pr-4 pl-2")}>
      <audio ref={audio} src={url ?? undefined} preload="metadata" onError={onExpired} />
      <button
        type="button"
        onClick={toggle}
        disabled={!url}
        aria-label={
          playing
            ? t({ en: "Pause voice message", km: "ផ្អាកសារសំឡេង" })
            : t({ en: "Play voice message", km: "ចាក់សារសំឡេង" })
        }
        className={cn(
          "flex size-8 shrink-0 press items-center justify-center rounded-full outline-none focus-visible:shadow-focus",
          mine ? "bg-white text-brand" : "bg-primary text-white",
        )}
      >
        {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="ml-0.5 size-3.5 fill-current" />}
      </button>
      <span
        className={cn("relative h-1.5 flex-1 overflow-hidden rounded-full", mine ? "bg-white/35" : "bg-line-strong/40")}
      >
        <span
          className={cn("absolute inset-0 origin-left rounded-full", mine ? "bg-white" : "bg-primary")}
          style={{ transform: `scaleX(${fraction})` }}
        />
      </span>
      <span className="text-label-s tabular-nums">{duration(playing || pos ? pos : total)}</span>
    </div>
  )
}

function SharedCard({
  href,
  author,
  thumb,
  caption,
  clip,
  loading,
  missing,
}: {
  href: string
  author?: { displayName: string; avatarUrl: string | null }
  thumb?: string | null
  caption?: string | null
  clip?: boolean
  loading?: boolean
  missing?: boolean
}) {
  const { t } = useLocale()
  if (loading) {
    return (
      <div className="w-[260px] rounded-[20px] border border-line bg-surface p-1.5">
        <div className="flex items-center gap-2 px-2 py-2">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="h-3 w-24 rounded-full" />
        </div>
        <Skeleton className="aspect-[258/180] w-full rounded-[14px]" />
      </div>
    )
  }
  if (missing) {
    return (
      <p className="rounded-[20px] border border-dashed border-line px-4 py-3 text-body-s text-faint">
        {clip
          ? t({ en: "This clip isn’t available", km: "ក្លីបនេះមិនមានទេ" })
          : t({ en: "This post isn’t available", km: "ការបង្ហោះនេះមិនមានទេ" })}
      </p>
    )
  }
  const km = caption ? hasKhmer(caption) : false
  return (
    <Link
      href={href}
      className="block w-[260px] overflow-hidden rounded-[20px] border border-line bg-surface p-1.5 text-foreground outline-none hover:bg-hover focus-visible:shadow-focus"
    >
      <span className="flex items-center gap-2 px-2 py-2 text-label-m">
        <UserAvatar src={author?.avatarUrl} name={author?.displayName} alt="" size={24} />
        <span className="truncate">{author?.displayName}</span>
        {clip && <SquarePlay className="ml-auto size-4 shrink-0 text-brand-text" />}
      </span>
      {thumb ? (
        <span
          className={cn(
            "relative block overflow-hidden rounded-[14px] bg-subtle",
            clip ? "aspect-[9/12]" : "aspect-[258/180]",
          )}
        >
          <RemoteImage src={thumb} alt="" fill sizes="260px" className="object-cover" />
        </span>
      ) : null}
      {caption && (
        <span
          lang={km ? "km" : undefined}
          className={cn("line-clamp-2 px-2 py-2", km ? "font-khmer text-km-small" : "text-body-s")}
        >
          {caption}
        </span>
      )}
    </Link>
  )
}

function SharedPost({ id }: { id: string }) {
  const { data, error, isLoading } = useApi(keys.post(id), () => api.posts.get(id))
  const image = data?.media.find((m) => m.kind === "image")
  return (
    <SharedCard
      href={`/post/${id}`}
      loading={isLoading}
      missing={!!error && !data}
      author={data?.author}
      thumb={image?.url ?? null}
      caption={data?.caption}
    />
  )
}

function SharedReel({ id }: { id: string }) {
  const { data, error, isLoading } = useApi(keys.reel(id), () => api.reels.get(id))
  return (
    <SharedCard
      clip
      href={`/clips?id=${id}`}
      loading={isLoading}
      missing={!!error && !data}
      author={data?.author}
      thumb={data?.thumbnailUrl}
      caption={data?.caption}
    />
  )
}

/** Link preview card (server-generated: title, description, image) */
function LinkPreview({ preview, mine }: { preview: LinkPreviewResponse; mine: boolean }) {
  let host = preview.url
  try {
    host = new URL(preview.url).hostname.replace(/^www\./, "")
  } catch {}
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        "mx-1.5 mb-1.5 block overflow-hidden rounded-[14px] outline-none focus-visible:shadow-focus",
        mine ? "bg-white/15 hover:bg-white/20" : "bg-subtle hover:bg-hover",
      )}
    >
      {preview.imageUrl && (
        <span className="relative block aspect-[1.91/1] w-full bg-subtle">
          <RemoteImage src={preview.imageUrl} alt="" fill sizes="320px" className="object-cover" />
        </span>
      )}
      <span className="block px-3 py-2">
        <span className="block truncate text-caption opacity-80">{host}</span>
        {preview.title && <span className="line-clamp-2 text-label-m">{preview.title}</span>}
        {preview.description && <span className="line-clamp-2 text-caption opacity-80">{preview.description}</span>}
      </span>
    </a>
  )
}
