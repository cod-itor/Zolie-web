"use client"

/**
 * Interactive story stickers (Figma: Story sticker — Question, Emoji slider, Countdown).
 *   question     → POST /stories/{id}/stickers/{stickerId}/responses {text}
 *   emoji slider → POST …/responses {value 0–100}
 *   countdown    → PUT / DELETE …/reminder
 *   poll / quiz  → POST …/votes {option} (returns the sticker with counts; quiz reveals the right answer)
 *   link         → opens the address · mention → the person's profile
 * `preview` renders a static version (story editor, landing page). Own stickers show the answer count.
 */
import { useState } from "react"
import Link from "next/link"
import { Bell, BellRing, Check, Link2, Send, X } from "lucide-react"
import { toast } from "sonner"

import { api, errorMessage, hasCode } from "@/lib/api"
import { kmDigits } from "@/lib/format"
import { optimistic } from "@/lib/api/optimistic"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { StickerResponse } from "@/types/api"

import { countdownParts } from "./story-utils"
import { useNow } from "./use-now"

/** What the sticker needs to render; the full StickerResponse when it's live. */
export type StickerView = Pick<StickerResponse, "type" | "prompt" | "emoji" | "endsAt"> & Partial<StickerResponse>

type Props = {
  sticker: StickerView
  className?: string
  preview?: boolean
  /** Story the sticker belongs to (needed to answer) */
  storyId?: string
  isMine?: boolean
  /** The viewer pauses while you type / drag */
  onInteract?: (busy: boolean) => void
  /** Local cache update after answering / toggling the reminder */
  onChange?: (sticker: StickerView) => void
  /** Own sticker: open the answers list */
  onOpenAnswers?: () => void
}

export function StorySticker(props: Props) {
  if (props.sticker.type === "poll" || props.sticker.type === "quiz") return <Choices {...props} />
  if (props.sticker.type === "link") return <LinkSticker {...props} />
  if (props.sticker.type === "mention") return <MentionSticker {...props} />
  if (props.sticker.type === "countdown") return <Countdown {...props} />
  if (props.sticker.type === "emoji_slider") return <EmojiSlider {...props} />
  return <Question {...props} />
}

function OwnerCount({ count, onOpen, light }: { count: number; onOpen?: () => void; light?: boolean }) {
  const { t, locale } = useLocale()
  return (
    <button
      type="button"
      lang={locale}
      onClick={onOpen}
      className={cn(
        "mt-3 h-9 w-full press rounded-full text-label-m outline-none focus-visible:shadow-focus",
        light ? "bg-[#f3effa] text-ink hover:bg-[#e9e0fb]" : "bg-white/15 hover:bg-white/25",
      )}
    >
      {t({
        en: `${count} ${count === 1 ? "response" : "responses"} · See all`,
        km: `ការឆ្លើយតប ${count} · មើលទាំងអស់`,
      })}
    </button>
  )
}

function Countdown({ sticker, className, preview, storyId, isMine, onChange, onOpenAnswers }: Props) {
  const { t, locale } = useLocale()
  const now = useNow()
  const parts = countdownParts(sticker.endsAt, now || Date.parse(sticker.endsAt ?? "") - 6 * 3_600_000)
  const reminded = !!sticker.reminderSet
  const pad = (n: number) => String(n).padStart(2, "0")

  function toggle() {
    if (!storyId || !sticker.id) return
    const id = sticker.id
    const next = !reminded
    void optimistic({
      apply: () => onChange?.({ ...sticker, reminderSet: next }),
      rollback: () => onChange?.({ ...sticker, reminderSet: !next }),
      request: () => (next ? api.stories.setReminder(storyId, id) : api.stories.removeReminder(storyId, id)),
      onSuccess: () => next && toast.success(t({ en: "We’ll remind you when it ends", km: "យើងនឹងរំលឹកអ្នកនៅពេលវាបញ្ចប់" })),
      failMessage: t({ en: "Couldn’t update the reminder", km: "មិនអាចកែការរំលឹកបានទេ" }),
      locale,
    })
  }

  return (
    <div className={cn("w-[260px] rounded-[22px] bg-ink-raised p-4 text-center text-white shadow-lg", className)}>
      <p lang={locale} className="text-overline text-[#c4a8ff] uppercase">
        {t({ en: "Countdown", km: "រាប់ថយក្រោយ" })}
      </p>
      <p dir="auto" className="mt-1 text-title-l [overflow-wrap:anywhere]">
        {sticker.prompt}
      </p>
      {parts.ended && !preview ? (
        <p lang={locale} className="mt-3 animate-pop text-title-m">
          {t({ en: "It’s time! 🎉", km: "ដល់ពេលហើយ! 🎉" })}
        </p>
      ) : (
        <div className="mt-3 flex justify-center gap-2" aria-live="off">
          {(
            [
              [pad(parts.hours), { en: "hrs", km: "ម៉ោង" }],
              [pad(parts.minutes), { en: "min", km: "នាទី" }],
              [pad(parts.seconds), { en: "sec", km: "វិនាទី" }],
            ] as const
          ).map(([n, l]) => (
            <span key={l.en} className="flex w-16 flex-col items-center rounded-[14px] bg-white/10 py-2">
              <span className="text-stat tabular-nums">{locale === "km" ? kmDigits(n) : n}</span>
              <span lang={locale} className="text-caption text-white/60">
                {t(l)}
              </span>
            </span>
          ))}
        </div>
      )}
      {!preview &&
        (isMine ? (
          <OwnerCount count={sticker.responseCount ?? 0} onOpen={onOpenAnswers} />
        ) : (
          !parts.ended && (
            <button
              type="button"
              lang={locale}
              aria-pressed={reminded}
              onClick={toggle}
              className="mt-3 flex h-9 w-full press items-center justify-center gap-1.5 rounded-full bg-white/15 text-label-m outline-none hover:bg-white/25 focus-visible:shadow-focus"
            >
              {reminded ? (
                <BellRing key="on" className="size-4 animate-pop" aria-hidden="true" />
              ) : (
                <Bell key="off" className="size-4" aria-hidden="true" />
              )}
              {reminded ? t({ en: "Reminder set", km: "បានកំណត់ការរំលឹក" }) : t({ en: "Remind me", km: "រំលឹកខ្ញុំ" })}
            </button>
          )
        ))}
    </div>
  )
}

function EmojiSlider({ sticker, className, preview, storyId, isMine, onInteract, onChange, onOpenAnswers }: Props) {
  const { t, locale } = useLocale()
  const [value, setValue] = useState(50)
  const [sending, setSending] = useState(false)
  const answered = !!sticker.answered
  const locked = preview || isMine || answered || sending

  async function send() {
    onInteract?.(false)
    if (!storyId || !sticker.id || locked) return
    setSending(true)
    try {
      await api.stories.answerSticker(storyId, sticker.id, { value })
      onChange?.({ ...sticker, answered: true })
      toast.success(t({ en: "Sent", km: "បានផ្ញើ" }))
    } catch (e) {
      if (hasCode(e, "ALREADY_ANSWERED")) onChange?.({ ...sticker, answered: true })
      else toast.error(errorMessage(e, locale))
    } finally {
      setSending(false)
    }
  }

  const shown = preview ? 65 : value
  return (
    <div className={cn("w-[280px] rounded-[22px] bg-white p-4 text-ink shadow-lg", className)}>
      {sticker.prompt && (
        <p dir="auto" className="text-center text-title-m [overflow-wrap:anywhere]">
          {sticker.prompt}
        </p>
      )}
      <label className={cn("relative mt-4 block h-10", locked ? "cursor-default" : "cursor-pointer")}>
        <span className="sr-only">{sticker.prompt ?? t({ en: "Emoji slider", km: "ស្លាយអារម្មណ៍" })}</span>
        <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,#efe7ff,#f5a524_60%,#f43f6e)]" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 text-[32px] leading-none transition-transform duration-micro"
          style={{ left: `${shown}%`, transform: `translate(-50%,-50%) scale(${0.8 + shown / 250})` }}
        >
          {sticker.emoji}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={shown}
          disabled={locked}
          onPointerDown={() => onInteract?.(true)}
          onFocus={() => onInteract?.(true)}
          onBlur={() => onInteract?.(false)}
          onChange={(e) => setValue(+e.target.value)}
          onPointerUp={() => void send()}
          onKeyUp={(e) => (e.key === "Enter" || e.key === " ") && void send()}
          className="absolute inset-0 w-full cursor-[inherit] opacity-0"
        />
      </label>
      {!preview && isMine && <OwnerCount light count={sticker.responseCount ?? 0} onOpen={onOpenAnswers} />}
      {!preview && !isMine && answered && (
        <p
          lang={locale}
          className="mt-2 flex animate-fade-in items-center justify-center gap-1 text-label-s text-[#6e6388]"
        >
          <Check className="size-3.5" aria-hidden="true" /> {t({ en: "Answer sent", km: "បានផ្ញើចម្លើយ" })}
        </p>
      )}
    </div>
  )
}

function Question({ sticker, className, preview, storyId, isMine, onInteract, onChange, onOpenAnswers }: Props) {
  const { t, locale } = useLocale()
  const [answer, setAnswer] = useState("")
  const [sending, setSending] = useState(false)
  const answered = !!sticker.answered

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const text = answer.trim()
    if (!text || !storyId || !sticker.id || sending) return
    setSending(true)
    try {
      await api.stories.answerSticker(storyId, sticker.id, { text })
      setAnswer("")
      onChange?.({ ...sticker, answered: true })
      toast.success(t({ en: "Answer sent", km: "បានផ្ញើចម្លើយ" }))
      onInteract?.(false)
    } catch (err) {
      if (hasCode(err, "ALREADY_ANSWERED")) onChange?.({ ...sticker, answered: true })
      else toast.error(errorMessage(err, locale))
    } finally {
      setSending(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className={cn("w-[290px] overflow-hidden rounded-[22px] bg-white text-ink shadow-lg", className)}
    >
      <p dir="auto" className="bg-sunrise px-4 py-3 text-center text-title-m [overflow-wrap:anywhere] text-white">
        {sticker.prompt}
      </p>
      {preview ? (
        <div className="p-3">
          <span
            lang={locale}
            className="block h-10 rounded-full bg-[#f3effa] px-4 text-body-m leading-10 text-[#6e6388]"
          >
            {t({ en: "Type something…", km: "សរសេរអ្វីមួយ…" })}
          </span>
        </div>
      ) : isMine ? (
        <div className="px-3 pb-3">
          <OwnerCount light count={sticker.responseCount ?? 0} onOpen={onOpenAnswers} />
        </div>
      ) : answered ? (
        <p
          lang={locale}
          className="flex animate-fade-in items-center justify-center gap-1.5 p-4 text-label-m text-[#6e6388]"
        >
          <Check className="size-4" aria-hidden="true" /> {t({ en: "You answered", km: "អ្នកបានឆ្លើយហើយ" })}
        </p>
      ) : (
        <div className="flex items-center gap-2 p-3">
          <label className="sr-only" htmlFor={`story-q-${sticker.id ?? "x"}`}>
            {t({ en: "Your answer", km: "ចម្លើយរបស់អ្នក" })}
          </label>
          <input
            id={`story-q-${sticker.id ?? "x"}`}
            value={answer}
            maxLength={300}
            dir="auto"
            onFocus={() => onInteract?.(true)}
            onBlur={() => onInteract?.(false)}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={t({ en: "Type something…", km: "សរសេរអ្វីមួយ…" })}
            className="h-10 min-w-0 flex-1 rounded-full bg-[#f3effa] px-4 text-body-m outline-none placeholder:text-[#6e6388] focus-visible:shadow-focus"
          />
          <button
            type="submit"
            aria-label={t({ en: "Send answer", km: "ផ្ញើចម្លើយ" })}
            disabled={!answer.trim() || sending}
            className="flex size-10 press items-center justify-center rounded-full bg-brand text-white disabled:opacity-40"
          >
            <Send className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </form>
  )
}

/** Poll and quiz: tap a choice to vote; afterwards (or for the owner) the results show as bars. */
function Choices({ sticker, className, preview, storyId, isMine, onChange, onOpenAnswers }: Props) {
  const { t, locale } = useLocale()
  const [voting, setVoting] = useState<number | null>(null)
  const quiz = sticker.type === "quiz"
  const options = sticker.options ?? []
  const mine = sticker.myOption ?? null
  const showResults = !preview && (isMine || mine !== null)
  const total = options.reduce((n, o) => n + (o.voteCount ?? 0), 0)
  const num = (n: number) => (locale === "km" ? kmDigits(n) : String(n))

  async function vote(i: number) {
    if (preview || isMine || mine !== null || voting !== null || !storyId || !sticker.id) return
    setVoting(i)
    const before = sticker
    onChange?.({ ...sticker, myOption: i, answered: true })
    try {
      const fresh = await api.stories.vote(storyId, sticker.id, i)
      onChange?.(fresh)
    } catch (e) {
      if (hasCode(e, "ALREADY_ANSWERED")) onChange?.({ ...before, answered: true })
      else {
        onChange?.(before)
        toast.error(errorMessage(e, locale))
      }
    } finally {
      setVoting(null)
    }
  }

  return (
    <div className={cn("w-[280px] rounded-[22px] bg-white p-4 text-ink shadow-lg", className)}>
      {sticker.prompt && (
        <p dir="auto" className="mb-3 text-center text-title-m [overflow-wrap:anywhere]">
          {sticker.prompt}
        </p>
      )}
      {quiz && !sticker.prompt && (
        <p lang={locale} className="mb-3 text-center text-overline text-[#6e6388] uppercase">
          {t({ en: "Quiz", km: "សំណួរប្រកួត" })}
        </p>
      )}
      <div className="flex flex-col gap-2" role="group">
        {options.map((o) => {
          const picked = mine === o.index
          const right = quiz && showResults && sticker.correctOption === o.index
          const wrong = quiz && picked && sticker.correctOption != null && sticker.correctOption !== o.index
          // Percent from the counts when we have them (the server value is only a fallback), clamped to 0–100
          const pct = Math.min(
            100,
            Math.max(0, total > 0 && o.voteCount != null ? Math.round((o.voteCount * 100) / total) : (o.percent ?? 0)),
          )
          return (
            <button
              key={o.index}
              type="button"
              disabled={preview || isMine || mine !== null || voting !== null}
              aria-pressed={picked}
              onClick={() => void vote(o.index)}
              className={cn(
                "relative flex min-h-11 items-center overflow-hidden rounded-[14px] border px-3 text-left text-label-l outline-none focus-visible:shadow-focus disabled:cursor-default",
                right ? "border-[#22c55e]" : wrong ? "border-danger" : picked ? "border-primary" : "border-[#e3dbf3]",
              )}
            >
              {showResults && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-y-0 left-0 origin-left transition-transform duration-large ease-enter",
                    right ? "bg-[#22c55e]/20" : wrong ? "bg-danger/15" : "bg-[#efe7ff]",
                  )}
                  style={{ width: "100%", transform: `scaleX(${pct / 100})` }}
                />
              )}
              <span dir="auto" className="relative flex-1 py-2 [overflow-wrap:anywhere]">
                {o.text}
              </span>
              {voting === o.index && (
                <span className="relative size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              )}
              {showResults && (
                <span className="relative flex items-center gap-1 text-label-s text-[#6e6388] tabular-nums">
                  {right && <Check className="size-4 animate-pop text-[#16a34a]" aria-hidden="true" />}
                  {wrong && <X className="size-4 animate-pop text-danger" aria-hidden="true" />}
                  {num(pct)}%
                </span>
              )}
            </button>
          )
        })}
      </div>
      {!preview && quiz && mine !== null && sticker.isCorrect != null && (
        <p lang={locale} className="mt-2 animate-fade-in text-center text-label-m">
          {sticker.isCorrect ? t({ en: "You got it! 🎉", km: "ត្រឹមត្រូវ! 🎉" }) : t({ en: "Not quite", km: "មិនទាន់ត្រូវ" })}
        </p>
      )}
      {!preview && isMine && <OwnerCount light count={sticker.responseCount ?? 0} onOpen={onOpenAnswers} />}
    </div>
  )
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}

function LinkSticker({ sticker, className, preview }: Props) {
  const label = sticker.prompt || (sticker.url ? hostOf(sticker.url) : "Link")
  const body = (
    <span className="inline-flex max-w-[260px] items-center gap-2 rounded-full bg-white px-4 py-2.5 text-label-l text-brand-text shadow-lg">
      <Link2 className="size-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </span>
  )
  if (preview || !sticker.url) return <span className={className}>{body}</span>
  return (
    <a
      href={sticker.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn("block rounded-full outline-none focus-visible:shadow-focus", className)}
    >
      {body}
    </a>
  )
}

function MentionSticker({ sticker, className, preview }: Props) {
  const u = sticker.mentionedUser
  if (!u) return null
  const body = (
    <span className="inline-flex items-center rounded-[12px] bg-white px-3 py-1.5 text-title-m text-ink uppercase shadow-lg">
      @{u.username}
    </span>
  )
  if (preview) return <span className={className}>{body}</span>
  return (
    <Link
      href={`/u/${u.username}`}
      className={cn("block rounded-[12px] outline-none focus-visible:shadow-focus", className)}
    >
      {body}
    </Link>
  )
}
