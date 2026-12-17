"use client"

/**
 * Clip editor (lazy-loaded by the upload page once a video is picked).
 *   • preview with play / pause / mute; plays only the kept range, looping
 *   • trim: start / end handles over a strip of ~10 frames (hidden <video> + canvas), rAF-throttled
 *     dragging, keyboard sliders (←/→ 0.1 s, Shift 1 s, Home / End), kept range ≤ 90 s
 *   • cover: scrub to pick the frame
 * Trim and cover only show when `trim` is on (server-side trim flag); the preview always shows.
 * Phones: "Trim & cover" opens the editor full screen; tablet / desktop: it sits in the side column.
 */
import { useEffect, useRef, useState } from "react"
import { Check, Pause, Play, Scissors, Volume2, VolumeX } from "lucide-react"

import { Button } from "@/components/ui/button"
import { kmDigits } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { clipLength, frameTimes, moveTrim, setCover, type ClipEdits } from "./clip-utils"

const FRAMES = 10
const THUMB_W = 54
const THUMB_H = 96

export default function ClipEditor({
  src,
  durationMs,
  edits,
  onChange,
  trim,
  children,
}: {
  src: string
  durationMs: number
  edits: ClipEdits
  onChange: (e: ClipEdits) => void
  /** Show trim + cover (feature flag) */
  trim: boolean
  /** Overlay inside the preview (upload status) */
  children?: React.ReactNode
}) {
  const { t, locale } = useLocale()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const playhead = useRef<HTMLSpanElement>(null)
  const range = useRef(edits)
  useEffect(() => {
    range.current = edits
  })

  const num = (s: string) => (locale === "km" ? kmDigits(s) : s)

  // Keep playback inside the kept range (loop back to the start)
  function onTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const v = e.currentTarget
    const { trimStartMs, trimEndMs } = range.current
    if (v.currentTime * 1000 >= trimEndMs - 30) v.currentTime = trimStartMs / 1000
    if (playhead.current && durationMs > 0)
      playhead.current.style.transform = `translateX(${((v.currentTime * 1000) / durationMs) * 100}cqw)`
  }

  function togglePlay() {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      const { trimStartMs, trimEndMs } = range.current
      const t = v.currentTime * 1000
      if (t < trimStartMs || t >= trimEndMs - 30) v.currentTime = trimStartMs / 1000
      void v.play().catch(() => {})
    } else v.pause()
  }

  // Seek the preview to a time, at most once per frame (used while dragging / scrubbing)
  const seekRaf = useRef(0)
  const seekTo = useRef(0)
  function previewAt(ms: number) {
    const v = videoRef.current
    if (!v) return
    if (!v.paused) v.pause()
    seekTo.current = ms
    if (seekRaf.current) return
    seekRaf.current = requestAnimationFrame(() => {
      seekRaf.current = 0
      v.currentTime = seekTo.current / 1000
    })
  }
  useEffect(() => () => cancelAnimationFrame(seekRaf.current), [])

  const preview = (
    <div
      className={cn(
        "relative overflow-hidden rounded-[22px] bg-black",
        expanded ? "min-h-0 flex-1 rounded-[18px] md:aspect-[9/16] md:flex-none" : "aspect-[9/16]",
      )}
    >
      <video
        ref={videoRef}
        src={src}
        muted={muted}
        autoPlay
        playsInline
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = range.current.trimStartMs / 1000
        }}
        className={cn("absolute inset-0 size-full", expanded ? "object-contain" : "object-cover")}
        aria-label={t({ en: "Clip preview", km: "មើលក្លីបជាមុន" })}
      />
      <div className="absolute top-2 right-2 flex gap-1.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? t({ en: "Pause", km: "ផ្អាក" }) : t({ en: "Play", km: "ចាក់" })}
          className="flex size-9 press items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm outline-none focus-visible:shadow-focus"
        >
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={!muted}
          aria-label={muted ? t({ en: "Unmute", km: "បើកសំឡេង" }) : t({ en: "Mute", km: "បិទសំឡេង" })}
          className="flex size-9 press items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm outline-none focus-visible:shadow-focus"
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </button>
      </div>
      <span className="absolute top-2 left-2 rounded-full bg-black/50 px-2 py-0.5 text-label-s text-white tabular-nums">
        {num(clipLength(trim ? edits.trimEndMs - edits.trimStartMs : durationMs))}
      </span>
      {!expanded && children}
    </div>
  )

  if (!trim) return preview

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        // Phones: full-screen editor; tablet + desktop: inline in the side column
        expanded &&
          "fixed inset-0 z-50 bg-ink p-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] text-white md:static md:z-auto md:bg-transparent md:p-0 md:text-inherit",
      )}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      aria-label={expanded ? t({ en: "Edit clip", km: "កែក្លីប" }) : undefined}
    >
      {expanded && (
        <div className="flex items-center justify-between md:hidden">
          <span lang={locale} className="text-title-m">
            {t({ en: "Trim & cover", km: "កាត់ និងរូបក្រប" })}
          </span>
          <Button size="sm" onClick={() => setExpanded(false)} className="press">
            <Check /> {t({ en: "Done", km: "រួចរាល់" })}
          </Button>
        </div>
      )}
      {preview}
      <Button
        variant="outline"
        size="sm"
        className={cn("press md:hidden", expanded && "hidden")}
        onClick={() => setExpanded(true)}
      >
        <Scissors /> <span lang={locale}>{t({ en: "Trim & cover", km: "កាត់ និងរូបក្រប" })}</span>
      </Button>
      <div className={cn("flex-col gap-3", expanded ? "flex" : "hidden md:flex")}>
        <TrimBar
          src={src}
          durationMs={durationMs}
          edits={edits}
          onChange={onChange}
          onPreview={previewAt}
          playhead={playhead}
          dark={expanded}
        />
        <label className="flex flex-col gap-1.5">
          <span lang={locale} className={cn("text-label-m", expanded ? "text-white/80" : "text-muted-foreground")}>
            {t({ en: "Cover frame", km: "រូបក្រប" })} · {num(clipLength(edits.coverTimeMs))}
          </span>
          <input
            type="range"
            min={edits.trimStartMs}
            max={edits.trimEndMs}
            step={100}
            value={edits.coverTimeMs}
            onChange={(e) => {
              const next = setCover(edits, Number(e.target.value))
              onChange(next)
              previewAt(next.coverTimeMs)
            }}
            className="w-full accent-[var(--color-primary)]"
            aria-valuetext={clipLength(edits.coverTimeMs)}
          />
        </label>
      </div>
    </div>
  )
}

/** Frame strip with draggable start / end handles. Pixel math uses the rect read once per drag. */
function TrimBar({
  src,
  durationMs,
  edits,
  onChange,
  onPreview,
  playhead,
  dark,
}: {
  src: string
  durationMs: number
  edits: ClipEdits
  onChange: (e: ClipEdits) => void
  onPreview: (ms: number) => void
  playhead: React.RefObject<HTMLSpanElement | null>
  dark: boolean
}) {
  const { t, locale } = useLocale()
  const frames = useFrames(src, durationMs)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ handle: "start" | "end"; left: number; width: number; x: number; raf: number } | null>(null)
  const latest = useRef(edits)
  useEffect(() => {
    latest.current = edits
  })

  const pct = (ms: number) => (durationMs > 0 ? (ms / durationMs) * 100 : 0)

  function down(handle: "start" | "end", e: React.PointerEvent) {
    const rect = track.current?.getBoundingClientRect()
    if (!rect) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { handle, left: rect.left, width: rect.width, x: e.clientX, raf: 0 }
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    d.x = e.clientX
    if (d.raf) return
    // At most one state update per frame while dragging
    d.raf = requestAnimationFrame(() => {
      d.raf = 0
      const ms = ((d.x - d.left) / d.width) * durationMs
      const next = moveTrim(latest.current, d.handle, ms, durationMs)
      onChange(next)
      onPreview(d.handle === "start" ? next.trimStartMs : next.trimEndMs)
    })
  }
  function up() {
    if (drag.current?.raf) cancelAnimationFrame(drag.current.raf)
    drag.current = null
  }
  function key(handle: "start" | "end", e: React.KeyboardEvent) {
    const step = e.shiftKey ? 1000 : 100
    const cur = handle === "start" ? edits.trimStartMs : edits.trimEndMs
    const to =
      e.key === "ArrowLeft" || e.key === "ArrowDown"
        ? cur - step
        : e.key === "ArrowRight" || e.key === "ArrowUp"
          ? cur + step
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? durationMs
              : null
    if (to === null) return
    e.preventDefault()
    const next = moveTrim(edits, handle, to, durationMs)
    onChange(next)
    onPreview(handle === "start" ? next.trimStartMs : next.trimEndMs)
  }

  const handle = (which: "start" | "end") => {
    const ms = which === "start" ? edits.trimStartMs : edits.trimEndMs
    return (
      <span
        role="slider"
        tabIndex={0}
        aria-label={
          which === "start" ? t({ en: "Trim start", km: "ចាប់ផ្តើមកាត់" }) : t({ en: "Trim end", km: "បញ្ចប់កាត់" })
        }
        aria-valuemin={0}
        aria-valuemax={durationMs}
        aria-valuenow={ms}
        aria-valuetext={clipLength(ms)}
        onPointerDown={(e) => down(which, e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => key(which, e)}
        className={cn(
          "absolute inset-y-0 z-10 flex w-4 cursor-ew-resize touch-none items-center justify-center bg-primary outline-none focus-visible:shadow-focus",
          which === "start" ? "-ml-4 rounded-l-[10px]" : "rounded-r-[10px]",
        )}
        style={{ left: `${pct(ms)}%` }}
      >
        <span className="h-5 w-0.5 rounded-full bg-white/90" />
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span lang={locale} className={cn("text-label-m", dark ? "text-white/80" : "text-muted-foreground")}>
        {t({ en: "Trim", km: "កាត់" })} · {clipLength(edits.trimStartMs)} – {clipLength(edits.trimEndMs)}
      </span>
      <div className="px-4">
        <div ref={track} className="[container-type:inline-size] relative h-14">
          <div className="absolute inset-0 flex overflow-hidden rounded-[10px] bg-subtle">
            {frames.map((url, i) =>
              url ? (
                // eslint-disable-next-line @next/next/no-img-element -- local frame thumbnails (object URLs)
                <img key={i} src={url} alt="" className="h-full min-w-0 flex-1 animate-fade-in object-cover" />
              ) : (
                <span key={i} className="shimmer h-full flex-1" />
              ),
            )}
          </div>
          {/* dim the parts that are cut */}
          <span
            className="pointer-events-none absolute inset-y-0 left-0 rounded-l-[10px] bg-black/55"
            style={{ width: `${pct(edits.trimStartMs)}%` }}
          />
          <span
            className="pointer-events-none absolute inset-y-0 right-0 rounded-r-[10px] bg-black/55"
            style={{ width: `${100 - pct(edits.trimEndMs)}%` }}
          />
          <span
            className="pointer-events-none absolute inset-y-0 border-y-[3px] border-primary"
            style={{ left: `${pct(edits.trimStartMs)}%`, right: `${100 - pct(edits.trimEndMs)}%` }}
          />
          {/* cover marker + playhead (transform only) */}
          <span
            className="pointer-events-none absolute -top-1.5 size-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-sun"
            style={{ left: `${pct(edits.coverTimeMs)}%` }}
          />
          <span ref={playhead} className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-white shadow" />
          {handle("start")}
          {handle("end")}
        </div>
      </div>
    </div>
  )
}

/** ~10 thumbnails from a hidden video (seek → draw → blob URL); revoked on unmount. */
function useFrames(src: string, durationMs: number): (string | null)[] {
  const [frames, setFrames] = useState<(string | null)[]>(() => Array(FRAMES).fill(null))
  useEffect(() => {
    let cancelled = false
    const urls: string[] = []
    const v = document.createElement("video")
    v.muted = true
    v.preload = "auto"
    v.playsInline = true
    v.src = src
    const canvas = document.createElement("canvas")
    canvas.width = THUMB_W
    canvas.height = THUMB_H
    const ctx = canvas.getContext("2d")
    const seek = (ms: number) =>
      new Promise<void>((resolve) => {
        const done = () => (v.removeEventListener("seeked", done), resolve())
        v.addEventListener("seeked", done)
        v.currentTime = ms / 1000
      })
    const run = async () => {
      await new Promise<void>((resolve) => {
        if (v.readyState >= 1) resolve()
        else v.addEventListener("loadedmetadata", () => resolve(), { once: true })
      })
      const times = frameTimes(durationMs, FRAMES)
      for (let i = 0; i < times.length && !cancelled; i++) {
        await seek(times[i])
        if (cancelled || !ctx) return
        // cover-crop the frame into the thumbnail
        const vw = v.videoWidth || THUMB_W
        const vh = v.videoHeight || THUMB_H
        const scale = Math.max(THUMB_W / vw, THUMB_H / vh)
        const w = vw * scale
        const h = vh * scale
        ctx.drawImage(v, (THUMB_W - w) / 2, (THUMB_H - h) / 2, w, h)
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.7))
        if (!blob || cancelled) return
        const url = URL.createObjectURL(blob)
        urls.push(url)
        setFrames((f) => f.map((x, k) => (k === i ? url : x)))
      }
    }
    void run().catch(() => {})
    return () => {
      cancelled = true
      v.removeAttribute("src")
      v.load()
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [src, durationMs])
  return frames
}
