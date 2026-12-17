"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Music, Pause, Play, Video, Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"

import { duration } from "@/lib/format"
import type { AudioTrack, MediaItem, PostResponse } from "@/types/api"

const TEXT_BG: Record<NonNullable<PostResponse["textBackground"]>, string> = {
  SUNRISE: "bg-sunrise",
  MEKONG: "bg-[linear-gradient(135deg,#0ea5a4,#3b82f6_55%,#7b2ff2)]",
  LOTUS: "bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)]",
}

export function TextPostCard({
  text,
  background = "SUNRISE",
}: {
  text: string
  background?: PostResponse["textBackground"]
}) {
  return (
    <div
      className={cn(
        "flex aspect-[574/340] w-full items-center justify-center rounded-lg px-8 py-10 text-center",
        TEXT_BG[background ?? "SUNRISE"],
      )}
    >
      <p className="max-w-[540px] text-[22px]/[30px] font-bold tracking-[-0.01em] text-balance text-white drop-shadow-sm sm:text-h2">
        {text}
      </p>
    </div>
  )
}

export function SinglePhoto({ item, priority }: { item: MediaItem; priority?: boolean }) {
  return (
    <div className="relative aspect-[574/600] w-full overflow-hidden rounded-lg bg-subtle">
      <Image
        src={item.url}
        alt={item.alt ?? ""}
        fill
        priority={priority}
        sizes="(min-width: 768px) 616px, calc(100vw - 56px)"
        className="object-cover"
      />
    </div>
  )
}

export function Carousel({ items }: { items: MediaItem[] }) {
  const [index, setIndex] = useState(0)
  const go = (d: number) => setIndex((i) => Math.min(items.length - 1, Math.max(0, i + d)))
  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <div
        className="group/c relative aspect-[574/600] w-full overflow-hidden rounded-lg bg-subtle"
        role="group"
        aria-roledescription="carousel"
        aria-label={`Photo ${index + 1} of ${items.length}`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1)
          if (e.key === "ArrowLeft") go(-1)
        }}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((m, i) => (
            <div key={m.url} className="relative h-full w-full shrink-0" aria-hidden={i !== index}>
              <Image
                src={m.url}
                alt={m.alt ?? ""}
                fill
                sizes="(min-width: 768px) 616px, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white backdrop-blur-sm">
          {index + 1}/{items.length}
        </span>
        {index > 0 && (
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => go(-1)}
            className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur-sm outline-none focus-visible:shadow-focus"
          >
            <ChevronLeft className="size-5" />
          </button>
        )}
        {index < items.length - 1 && (
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => go(1)}
            className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow-sm backdrop-blur-sm outline-none focus-visible:shadow-focus"
          >
            <ChevronRight className="size-5" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {items.map((m, i) => (
          <span
            key={m.url}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === index ? "w-4 bg-primary" : "w-1.5 bg-line-default",
            )}
          />
        ))}
      </div>
    </div>
  )
}

export function VideoPoster({ item }: { item: MediaItem }) {
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  return (
    <div className="relative aspect-[574/600] w-full overflow-hidden rounded-lg bg-black">
      <Image
        src={item.url}
        alt={item.alt ?? ""}
        fill
        sizes="(min-width: 768px) 616px, 100vw"
        className={cn("object-cover transition-transform duration-[20s] ease-linear", playing && "scale-110")}
      />
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause video" : "Play video"}
        className="absolute inset-0 flex items-center justify-center outline-none focus-visible:shadow-[inset_0_0_0_3px_var(--zo-border-focus)]"
      >
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-opacity",
            playing && "opacity-0",
          )}
        >
          {playing ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}
        </span>
      </button>
      <span className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white">
        <Video className="size-3.5" /> {duration(item.durationMs ?? 0)}
      </span>
      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Unmute" : "Mute"}
        className="absolute right-3 bottom-3 flex size-8 items-center justify-center rounded-full bg-black/55 text-white outline-none focus-visible:shadow-focus"
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
    </div>
  )
}

export function AudioPlayer({ track }: { track: AudioTrack }) {
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(31_000)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    if (!playing) return
    timer.current = setInterval(() => {
      setElapsed((e) => {
        if (e + 500 >= track.durationMs) {
          setPlaying(false)
          return 0
        }
        return e + 500
      })
    }, 500)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [playing, track.durationMs])
  const progress = elapsed / track.durationMs
  return (
    <div className="flex w-full items-center gap-3 rounded-lg bg-subtle p-3 pr-4">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause" : "Play"}
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand outline-none focus-visible:shadow-focus"
      >
        {playing ? <Pause className="size-5 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-label-m text-foreground">
          <Music className="size-3.5 text-brand-text" /> {track.title}
        </p>
        <div className="mt-1.5 flex h-7 items-center gap-[3px]" aria-hidden="true">
          {track.waveform.map((h, i) => (
            <span
              key={i}
              className={cn(
                "w-[3px] rounded-full",
                i / track.waveform.length <= progress ? "bg-primary" : "bg-brand-soft-hover",
              )}
              style={{ height: `${Math.round(h * 100)}%` }}
            />
          ))}
        </div>
      </div>
      <span className="shrink-0 text-caption text-faint tabular-nums">
        {duration(elapsed)} / {duration(track.durationMs)}
      </span>
    </div>
  )
}
