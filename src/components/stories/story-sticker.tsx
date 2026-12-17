"use client"

import { useState } from "react"
import { Send } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import type { StorySticker as Sticker } from "@/types/api"

/** Interactive story stickers (Figma: Story sticker — Question, Emoji slider, Countdown). */
export function StorySticker({
  sticker,
  className,
  preview = false,
}: {
  sticker: Sticker
  className?: string
  preview?: boolean
}) {
  if (sticker.type === "COUNTDOWN") return <Countdown sticker={sticker} className={className} preview={preview} />
  if (sticker.type === "EMOJI_SLIDER") return <EmojiSlider sticker={sticker} className={className} />
  return <Question sticker={sticker} className={className} />
}

function Countdown({ sticker, className, preview }: { sticker: Sticker; className?: string; preview?: boolean }) {
  // Remaining time is shown against the demo clock so the design numbers stay stable.
  const parts = [
    ["02", "days"],
    ["14", "hrs"],
    ["37", "min"],
  ]
  const [reminded, setReminded] = useState(false)
  return (
    <div className={cn("w-[260px] rounded-[22px] bg-ink-raised p-4 text-center text-white shadow-lg", className)}>
      <p className="text-overline text-[#c4a8ff] uppercase">Countdown</p>
      <p className="mt-1 text-title-l">{sticker.prompt}</p>
      <div className="mt-3 flex justify-center gap-2">
        {parts.map(([n, l]) => (
          <span key={l} className="flex w-16 flex-col items-center rounded-[14px] bg-white/10 py-2">
            <span className="text-stat tabular-nums">{n}</span>
            <span className="text-caption text-white/60">{l}</span>
          </span>
        ))}
      </div>
      {!preview && (
        <button
          type="button"
          onClick={() => {
            setReminded(true)
            toast.success("We’ll remind you when it starts")
          }}
          className="mt-3 h-9 w-full rounded-full bg-white/15 text-label-m outline-none hover:bg-white/25 focus-visible:shadow-focus"
        >
          {reminded ? "Reminder set ✓" : "Remind me"}
        </button>
      )}
    </div>
  )
}

function EmojiSlider({ sticker, className }: { sticker: Sticker; className?: string }) {
  const [value, setValue] = useState(65)
  return (
    <div className={cn("w-[280px] rounded-[22px] bg-white p-4 text-ink shadow-lg", className)}>
      <p className="text-center text-title-m">{sticker.prompt}</p>
      <label className="relative mt-4 block h-10">
        <span className="sr-only">{sticker.prompt}</span>
        <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,#efe7ff,#f5a524_60%,#f43f6e)]" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[32px] leading-none"
          style={{ left: `${value}%`, transform: `translate(-50%,-50%) scale(${0.8 + value / 250})` }}
        >
          {sticker.emoji}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => setValue(+e.target.value)}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}

function Question({ sticker, className }: { sticker: Sticker; className?: string }) {
  const [answer, setAnswer] = useState("")
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!answer.trim()) return
        toast.success("Answer sent")
        setAnswer("")
      }}
      className={cn("w-[290px] overflow-hidden rounded-[22px] bg-white text-ink shadow-lg", className)}
    >
      <p className="bg-sunrise px-4 py-3 text-center text-title-m text-white">{sticker.prompt}</p>
      <div className="flex items-center gap-2 p-3">
        <label className="sr-only" htmlFor="story-q">
          Your answer
        </label>
        <input
          id="story-q"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type something…"
          className="h-10 min-w-0 flex-1 rounded-full bg-[#f3effa] px-4 text-body-m outline-none placeholder:text-[#6e6388] focus-visible:shadow-focus"
        />
        <button
          type="submit"
          aria-label="Send answer"
          disabled={!answer.trim()}
          className="flex size-10 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40"
        >
          <Send className="size-4" />
        </button>
      </div>
    </form>
  )
}
