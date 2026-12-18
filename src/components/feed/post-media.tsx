"use client"

/**
 * Media for every post type. API media URLs are presigned and expire after an hour:
 * every renderer takes `onExpired` and calls it once when the browser can't load the URL,
 * so the owner can refetch the post and pass fresh URLs.
 * Videos only load and play while on screen.
 */
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Loader2, Music, Pause, Play, Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"

import { RemoteImage } from "@/components/shared/remote-image"
import { RichText } from "@/components/shared/rich-text"
import { duration } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { MediaItemResponse, SoundResponse } from "@/types/api"

import { textBackground, textStyleClass } from "./post-utils"

const SIZES = "(min-width: 768px) 616px, calc(100vw - 56px)"

/** Aspect ratio from the media's size, kept between 4:5 (tall) and 1.91:1 (wide) like other feeds. */
export function aspectOf(item: Pick<MediaItemResponse, "width" | "height"> | undefined) {
  if (!item?.width || !item?.height) return 1
  return Math.min(1.91, Math.max(0.8, item.width / item.height))
}

export function TextPostCard({
  text,
  background,
  textStyle,
}: {
  text: string
  background?: string | null
  textStyle?: string | null
}) {
  const bg = textBackground(background)
  const km = /[ក-៿]/.test(text)
  const long = text.length > 140
  return (
    <div
      className={cn(
        "flex min-h-[220px] w-full items-center justify-center rounded-lg px-8 py-10 text-center",
        bg.className,
      )}
      style={bg.color ? { background: bg.color } : undefined}
    >
      <RichText
        text={text}
        as="div"
        className={cn(
          "max-w-[540px] text-balance break-words whitespace-pre-line text-white drop-shadow-sm",
          km
            ? "font-khmer text-[20px]/[38px] sm:text-[24px]/[44px]"
            : long
              ? "text-[18px]/[28px]"
              : "text-[22px]/[30px] sm:text-h2",
          textStyleClass(textStyle),
        )}
        linkClassName="text-white underline decoration-white/60 underline-offset-2 hover:decoration-white"
      />
    </div>
  )
}

export function SinglePhoto({
  item,
  priority,
  onExpired,
  alt = "",
}: {
  item: MediaItemResponse
  priority?: boolean
  onExpired?: () => void
  alt?: string
}) {
  return (
    <div
      className="relative max-h-[min(560px,75vh)] w-full overflow-hidden rounded-lg bg-subtle"
      style={{ aspectRatio: aspectOf(item) }}
    >
      <RemoteImage
        src={item.url}
        alt={item.altText || alt}
        fill
        priority={priority}
        sizes={SIZES}
        className="object-cover"
        onExpired={onExpired}
      />
    </div>
  )
}

export function Carousel({
  items,
  onExpired,
  priority,
}: {
  items: MediaItemResponse[]
  onExpired?: () => void
  /** Load the first slide eagerly (first feed card / post page) */
  priority?: boolean
}) {
  const { t } = useLocale()
  const [index, setIndex] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const scrollFrame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(scrollFrame.current), [])
  const go = (i: number) => {
    const el = track.current
    const next = Math.min(items.length - 1, Math.max(0, i))
    el?.scrollTo({ left: next * el.clientWidth, behavior: "smooth" })
  }
  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <div
        className="group/c relative max-h-[min(560px,75vh)] w-full overflow-hidden rounded-lg bg-subtle"
        style={{ aspectRatio: aspectOf(items[0]) }}
        role="group"
        aria-roledescription="carousel"
        aria-label={t({ en: `Item ${index + 1} of ${items.length}`, km: `ធាតុ ${index + 1} នៃ ${items.length}` })}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1)
          if (e.key === "ArrowLeft") go(index - 1)
        }}
      >
        <div
          ref={track}
          onScroll={(e) => {
            // One read per frame at most (scroll fires faster than frames on some devices)
            const el = e.currentTarget
            if (scrollFrame.current) return
            scrollFrame.current = requestAnimationFrame(() => {
              scrollFrame.current = 0
              setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
            })
          }}
          className="scrollbar-none flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {items.map((m, i) => (
            <div key={m.id} className="relative h-full w-full shrink-0 snap-center" aria-hidden={i !== index}>
              {m.kind === "video" ? (
                <PostVideo item={m} onExpired={onExpired} fill />
              ) : (
                <RemoteImage
                  src={m.url}
                  alt={m.altText ?? ""}
                  fill
                  sizes={SIZES}
                  className="object-cover"
                  onExpired={onExpired}
                  priority={!!priority && i === 0}
                />
              )}
            </div>
          ))}
        </div>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-label-s text-white tabular-nums">
          {index + 1}/{items.length}
        </span>
        {index > 0 && (
          <button
            type="button"
            aria-label={t({ en: "Previous", km: "មុន" })}
            onClick={() => go(index - 1)}
            className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 press animate-fade-in items-center justify-center rounded-full bg-white/95 text-ink shadow-sm outline-none focus-visible:shadow-focus"
          >
            <ChevronLeft className="size-5" />
          </button>
        )}
        {index < items.length - 1 && (
          <button
            type="button"
            aria-label={t({ en: "Next", km: "បន្ទាប់" })}
            onClick={() => go(index + 1)}
            className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 press animate-fade-in items-center justify-center rounded-full bg-white/95 text-ink shadow-sm outline-none focus-visible:shadow-focus"
          >
            <ChevronRight className="size-5" />
          </button>
        )}
      </div>
      {/* Active dot stretches with a transform (no width animation → no layout per frame) */}
      <div className="flex items-center gap-2.5" aria-hidden="true">
        {items.map((m, i) => (
          <span
            key={m.id}
            className={cn(
              "size-1.5 rounded-full transition-[scale,background-color] duration-standard ease-enter",
              i === index ? "scale-x-200 bg-primary" : "bg-line-default",
            )}
          />
        ))}
      </div>
    </div>
  )
}

/** Plays (muted) only while at least 60% visible; loads nothing but metadata until then. */
export function PostVideo({
  item,
  onExpired,
  fill,
}: {
  item: MediaItemResponse
  onExpired?: () => void
  fill?: boolean
}) {
  const { t } = useLocale()
  const ref = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio >= 0.6), {
      threshold: [0, 0.6],
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (visible && !paused && !reduce) void el.play().catch(() => {})
    else el.pause()
  }, [visible, paused])

  const processing = !item.url
  return (
    <div
      className={cn("relative w-full overflow-hidden bg-black", fill ? "h-full" : "max-h-[min(560px,75vh)] rounded-lg")}
      style={fill ? undefined : { aspectRatio: aspectOf(item) }}
    >
      {processing || failedUrl === item.url ? (
        <div className="flex size-full flex-col items-center justify-center gap-2 text-body-s text-white/80">
          <Loader2 className="size-6 animate-spin" />
          {t({ en: "Video is processing…", km: "កំពុងរៀបចំវីដេអូ…" })}
        </div>
      ) : (
        <video
          ref={ref}
          src={item.url ?? undefined}
          muted={muted}
          playsInline
          loop
          preload="metadata"
          onError={() => {
            setFailedUrl(item.url)
            onExpired?.()
          }}
          className="size-full object-cover"
        />
      )}
      {!processing && (
        <>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? t({ en: "Play video", km: "ចាក់វីដេអូ" }) : t({ en: "Pause video", km: "ផ្អាកវីដេអូ" })}
            className="absolute inset-0 flex items-center justify-center outline-none focus-visible:shadow-[inset_0_0_0_3px_var(--zo-border-focus)]"
          >
            <span
              className={cn(
                "flex size-14 items-center justify-center rounded-full bg-black/55 text-white transition-[opacity,transform] duration-standard ease-enter",
                visible && !paused ? "scale-90 opacity-0" : "scale-100 opacity-100",
              )}
            >
              {visible && !paused ? (
                <Pause className="size-6 fill-current" />
              ) : (
                <Play className="ml-0.5 size-6 fill-current" />
              )}
            </span>
          </button>
          {item.durationMs ? (
            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white tabular-nums">
              {duration(item.durationMs)}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? t({ en: "Unmute", km: "បើកសំឡេង" }) : t({ en: "Mute", km: "បិទសំឡេង" })}
            className="absolute right-3 bottom-3 flex size-8 press items-center justify-center rounded-full bg-black/55 text-white outline-none focus-visible:shadow-focus"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </>
      )}
    </div>
  )
}

/** Deterministic pseudo-waveform from an id (the API sends no waveform). */
export function waveform(seed: string, n = 44) {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return Array.from(
    { length: n },
    (_, i) => 0.28 + 0.72 * Math.abs(Math.sin(i * 0.55 + (h % 97)) * Math.cos(i * 0.23 + (h % 13))),
  )
}

/** Real audio player (one <audio>), with a decorative waveform that fills as it plays. */
export function AudioPlayer({
  src,
  title,
  subtitle,
  seed,
  durationMs,
  onExpired,
}: {
  src: string | null
  title: string
  subtitle?: string | null
  seed: string
  durationMs?: number | null
  onExpired?: () => void
}) {
  const { t } = useLocale()
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [total, setTotal] = useState(durationMs ?? 0)
  const bars = waveform(seed)
  const progress = total > 0 ? elapsed / total : 0

  function toggle() {
    const el = ref.current
    if (!el || !src) return
    if (el.paused) void el.play().catch(() => setPlaying(false))
    else el.pause()
  }

  return (
    <div className="flex w-full items-center gap-3 rounded-lg bg-subtle p-3 pr-4">
      {src && (
        <audio
          ref={ref}
          src={src}
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            setElapsed(0)
          }}
          onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime * 1000)}
          onLoadedMetadata={(e) =>
            Number.isFinite(e.currentTarget.duration) && setTotal(e.currentTarget.duration * 1000)
          }
          onError={onExpired}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        disabled={!src}
        aria-label={playing ? t({ en: "Pause", km: "ផ្អាក" }) : t({ en: "Play", km: "ចាក់" })}
        className="flex size-12 shrink-0 press items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand outline-none focus-visible:shadow-focus disabled:opacity-50"
      >
        {playing ? <Pause className="size-5 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-label-m text-foreground">
          <Music className="size-3.5 shrink-0 text-brand-text" />
          <span className="truncate">{title}</span>
          {subtitle && <span className="truncate text-faint">· {subtitle}</span>}
        </p>
        <div
          className="mt-1.5 flex h-7 cursor-pointer items-center gap-[3px]"
          aria-hidden="true"
          onClick={(e) => {
            const el = ref.current
            if (!el || !total) return
            const r = e.currentTarget.getBoundingClientRect()
            el.currentTime = (((e.clientX - r.left) / r.width) * total) / 1000
          }}
        >
          {bars.map((h, i) => (
            <span
              key={i}
              className={cn(
                "w-[3px] shrink-0 rounded-full transition-colors duration-micro",
                i / bars.length <= progress && progress > 0 ? "bg-primary" : "bg-brand-soft-hover",
              )}
              style={{ height: `${Math.round(h * 100)}%` }}
            />
          ))}
        </div>
      </div>
      <span className="shrink-0 text-caption text-faint tabular-nums">
        {duration(elapsed)} / {duration(total)}
      </span>
    </div>
  )
}

/** "♪ Title · Artist" chip linking to the sound page. */
export function SoundChip({ sound, className }: { sound: SoundResponse; className?: string }) {
  return (
    <Link
      href={`/sounds/${sound.id}`}
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-label-s text-muted-foreground transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus",
        className,
      )}
    >
      <Music className="size-3.5 shrink-0 text-brand-text" aria-hidden="true" />
      <span className="truncate">
        {sound.title}
        {sound.artistName ? ` · ${sound.artistName}` : ""}
      </span>
    </Link>
  )
}
