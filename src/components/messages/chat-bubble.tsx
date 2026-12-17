"use client"

import { useState } from "react"
import Image from "next/image"
import { Pause, Play, SquarePlay } from "lucide-react"
import { cn } from "@/lib/utils"

import { bubbleTime, duration, hasKhmer } from "@/lib/format"
import type { MessageResponse } from "@/types/api"

const WAVE = [0.4, 0.7, 1, 0.6, 0.9, 0.5, 0.8, 1, 0.45, 0.7, 0.55, 0.9, 0.6, 0.35, 0.75, 0.5, 0.65, 0.4]

/** One chat message (Figma: Chat bubble — Text, Image, Voice, Shared post, Shared clip). */
export function ChatBubble({
  message,
  mine,
  showMeta = true,
  className,
}: {
  message: MessageResponse
  mine: boolean
  showMeta?: boolean
  className?: string
}) {
  const [playing, setPlaying] = useState(false)
  const km = message.text ? hasKhmer(message.text) : false
  const base = cn(
    "max-w-[min(420px,80%)] rounded-[20px]",
    mine
      ? "rounded-br-[6px] bg-bubble-sent text-bubble-on-sent"
      : "rounded-bl-[6px] border border-line bg-bubble-received text-bubble-on-received",
  )
  let body: React.ReactNode
  switch (message.type) {
    case "IMAGE":
      body = (
        <div
          className={cn(
            "relative aspect-[4/5] w-[240px] overflow-hidden rounded-[20px] border-[3px]",
            mine ? "rounded-br-[6px] border-bubble-sent" : "rounded-bl-[6px] border-line",
          )}
        >
          <Image src={message.mediaUrl!} alt="Shared photo" fill sizes="240px" className="object-cover" />
        </div>
      )
      break
    case "VOICE":
      body = (
        <div className={cn(base, "flex items-center gap-2.5 py-2 pr-4 pl-2")}>
          <button
            type="button"
            aria-label={playing ? "Pause voice message" : "Play voice message"}
            onClick={() => setPlaying((p) => !p)}
            className={cn(
              "flex size-8 items-center justify-center rounded-full outline-none focus-visible:shadow-focus",
              mine ? "bg-white text-brand" : "bg-primary text-white",
            )}
          >
            {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="ml-0.5 size-3.5 fill-current" />}
          </button>
          <span className="flex h-6 items-center gap-[2px]" aria-hidden="true">
            {WAVE.map((h, i) => (
              <span
                key={i}
                className={cn(
                  "w-[2.5px] rounded-full",
                  i < 6 ? (mine ? "bg-white" : "bg-foreground") : mine ? "bg-white/50" : "bg-line-strong/50",
                )}
                style={{ height: `${h * 100}%` }}
              />
            ))}
          </span>
          <span className="text-label-s tabular-nums">{duration(message.durationMs ?? 0)}</span>
        </div>
      )
      break
    case "SHARED_POST":
    case "SHARED_CLIP":
      body = (
        <div className="w-[272px] overflow-hidden rounded-[20px] border border-line bg-surface p-1.5 text-foreground">
          <p className="flex items-center gap-2 px-2 py-2 text-label-m">
            <span className="relative size-6 overflow-hidden rounded-full bg-subtle">
              <Image src="/images/avatars/dara.webp" alt="" fill sizes="48px" className="object-cover" />
            </span>
            {message.text}
            {message.type === "SHARED_CLIP" && <SquarePlay className="ml-auto size-4 text-brand-text" />}
          </p>
          <div className="relative aspect-[258/180] overflow-hidden rounded-[14px]">
            <Image src={message.mediaUrl!} alt="" fill sizes="272px" className="object-cover" />
          </div>
          <p
            lang={message.sharedTitle && hasKhmer(message.sharedTitle) ? "km" : undefined}
            className="truncate px-2 py-2 font-khmer text-km-small"
          >
            {message.sharedTitle}
          </p>
        </div>
      )
      break
    default:
      body = (
        <p
          lang={km ? "km" : undefined}
          className={cn(base, "px-3.5 py-2.5 whitespace-pre-wrap", km ? "font-khmer text-km-body" : "text-body-m")}
        >
          {message.text}
        </p>
      )
  }
  return (
    <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start", className)}>
      {body}
      {showMeta && (
        <span className="px-1 text-caption text-faint">
          <time dateTime={message.createdAt}>{bubbleTime(message.createdAt)}</time>
          {mine && message.status === "SEEN" && " · Seen"}
          {mine && message.status === "SENDING" && " · Sending…"}
        </span>
      )}
    </div>
  )
}
