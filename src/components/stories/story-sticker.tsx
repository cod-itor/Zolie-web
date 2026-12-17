"use client"

/**
 * Interactive story stickers (Figma: Story sticker — Question, Emoji slider, Countdown).
 *   question     → POST /stories/{id}/stickers/{stickerId}/responses {text}
 *   emoji slider → POST …/responses {value 0–100}
 *   countdown    → PUT / DELETE …/reminder
 * `preview` renders a static version (story editor, landing page). Own stickers show the answer count.
 */
import { useState } from "react"
import { Bell, BellRing, Check, Send } from "lucide-react"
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
