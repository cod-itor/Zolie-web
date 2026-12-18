"use client"

/**
 * Story photo editor (loaded with import() once a photo is picked):
 *   • OverlayLayer — text overlays (drag; pinch to scale / rotate; arrow keys move) and a pen canvas,
 *     drawn over the 9:16 preview. Pointer work is rAF-throttled; the frame rect is read once per gesture.
 *   • OverlayToolbar — add text, fonts, colours, background pill, size / rotation sliders, pen colours,
 *     sizes, undo, clear.
 *   • bakeStory — draws photo (cover-cropped to 9:16, ≤ 1920 px, EXIF orientation applied, EXIF dropped)
 *     + pen strokes + text into a canvas and returns a JPEG File (< 10 MB) for the normal upload.
 */
import { startTransition, useEffect, useRef } from "react"
import { Pen, RotateCw, Trash2, Type, Undo2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { newClientId } from "@/lib/api/optimistic"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import {
  bakeSize,
  clampUnit,
  newTextOverlay,
  PEN_SIZES,
  pillColors,
  pinch,
  STORY_COLORS,
  STORY_FONTS,
  storyFont,
  TEXT_SIZE,
  type PenStroke,
  type TextOverlay,
} from "./story-utils"

export type Tool = "move" | "pen"
export type PenStyle = { color: string; size: number }

// ── Layer over the preview ─────────────────────────────────────────

type Gesture = {
  id: string
  el: HTMLElement
  pointers: Map<number, { x: number; y: number }>
  start: { x: number; y: number; ox: number; oy: number }
  pinch?: { dist: number; angle: number; size: number; rotation: number }
  /** committed values when the gesture began (the element's left / top / font size) */
  orig: { x: number; y: number; size: number; rotation: number }
  /** live values during the gesture (only the transform shows them; state is set on release) */
  live: { x: number; y: number; size: number; rotation: number }
  raf: number
}

const overlayBase = (rotation: number) => `translate(-50%,-50%) rotate(${rotation}deg)`

export function OverlayLayer({
  overlays,
  onOverlays,
  strokes,
  onStrokes,
  selected,
  onSelect,
  tool,
  pen,
}: {
  overlays: TextOverlay[]
  onOverlays: (fn: (all: TextOverlay[]) => TextOverlay[]) => void
  strokes: PenStroke[]
  onStrokes: (s: PenStroke[]) => void
  selected: string | null
  onSelect: (id: string | null) => void
  tool: Tool
  pen: PenStyle
}) {
  const { t } = useLocale()
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rect = useRef({ left: 0, top: 0, width: 1, height: 1 })
  const current = useRef<PenStroke | null>(null)
  const strokesRef = useRef(strokes)
  useEffect(() => {
    strokesRef.current = strokes
  })

  // Size the canvas to the frame (device pixels) and redraw committed strokes
  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const { width, height } = root.getBoundingClientRect()
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (const s of strokesRef.current) drawStroke(ctx, s, canvas.width, canvas.height)
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(root)
    return () => ro.disconnect()
  }, [strokes])

  // ── pen ──
  const raf = useRef(0)
  /** How many points of the current stroke are already on the canvas (only new segments are drawn) */
  const drawnUpTo = useRef(0)
  function penDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (tool !== "pen") return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect()
    rect.current = { left: r.left, top: r.top, width: r.width, height: r.height }
    current.current = { color: pen.color, size: pen.size, points: [pointOf(e)] }
    drawnUpTo.current = 0
    scheduleDraw()
  }
  function pointOf(e: React.PointerEvent): [number, number] {
    const r = rect.current
    return [clampUnit((e.clientX - r.left) / r.width), clampUnit((e.clientY - r.top) / r.height)]
  }
  function penMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!current.current) return
    current.current.points.push(pointOf(e))
    scheduleDraw()
  }
  function scheduleDraw() {
    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const c = canvasRef.current
      const s = current.current
      const ctx = c?.getContext("2d")
      if (!c || !s || !ctx) return
      const from = Math.max(0, drawnUpTo.current - 1)
      drawStroke(ctx, { ...s, points: s.points.slice(from) }, c.width, c.height)
      drawnUpTo.current = s.points.length
    })
  }
  function penUp() {
    const s = current.current
    current.current = null
    if (s && s.points.length > 0) onStrokes([...strokesRef.current, s])
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  // ── text: drag with one pointer, pinch / rotate with two ──
  const gesture = useRef<Gesture | null>(null)
  const overlaysRef = useRef(overlays)
  useEffect(() => {
    overlaysRef.current = overlays
  })

  function textDown(e: React.PointerEvent<HTMLDivElement>, o: TextOverlay) {
    if (tool === "pen") return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelect(o.id)
    const root = rootRef.current?.getBoundingClientRect()
    if (root) rect.current = { left: root.left, top: root.top, width: root.width, height: root.height }
    const committed = { x: o.x, y: o.y, size: o.size, rotation: o.rotation }
    const g: Gesture =
      gesture.current?.id === o.id
        ? gesture.current
        : {
            id: o.id,
            el: e.currentTarget,
            pointers: new Map(),
            start: { x: e.clientX, y: e.clientY, ox: o.x, oy: o.y },
            orig: committed,
            live: { ...committed },
            raf: 0,
          }
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (g.pointers.size === 2) {
      const [a, b] = [...g.pointers.values()]
      g.pinch = {
        dist: Math.hypot(b.x - a.x, b.y - a.y),
        angle: Math.atan2(b.y - a.y, b.x - a.x),
        size: g.live.size,
        rotation: g.live.rotation,
      }
    } else {
      g.start = { x: e.clientX, y: e.clientY, ox: g.live.x, oy: g.live.y }
      g.pinch = undefined
    }
    gesture.current = g
  }
  /** One transform write per frame: offset from the committed spot, live rotation, scale vs committed size. */
  function paintGesture(g: Gesture) {
    const r = rect.current
    const dx = (g.live.x - g.orig.x) * r.width
    const dy = (g.live.y - g.orig.y) * r.height
    const k = g.live.size / g.orig.size
    g.el.style.transform = `translate3d(${dx}px,${dy}px,0) ${overlayBase(g.live.rotation)} scale(${k})`
  }
  function textMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || !g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (g.raf) return
    g.raf = requestAnimationFrame(() => {
      g.raf = 0
      const r = rect.current
      if (g.pinch && g.pointers.size >= 2) {
        const [a, b] = [...g.pointers.values()]
        const next = pinch(g.pinch, { dist: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) })
        g.live.size = next.size
        g.live.rotation = next.rotation
      } else {
        const p = [...g.pointers.values()][0]
        g.live.x = clampUnit(g.start.ox + (p.x - g.start.x) / r.width)
        g.live.y = clampUnit(g.start.oy + (p.y - g.start.y) / r.height)
      }
      paintGesture(g)
    })
  }
  function textUp(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g) return
    g.pointers.delete(e.pointerId)
    if (g.pointers.size === 1) {
      // continue as a drag with the remaining finger
      const p = [...g.pointers.values()][0]
      g.start = { x: p.x, y: p.y, ox: g.live.x, oy: g.live.y }
      g.pinch = undefined
    }
    if (g.pointers.size === 0) {
      cancelAnimationFrame(g.raf)
      gesture.current = null
      const { live, orig } = g
      // Commit once: back to the plain transform, the new left / top / font size come from state
      g.el.style.transform = overlayBase(live.rotation)
      if (live.x !== orig.x || live.y !== orig.y || live.size !== orig.size || live.rotation !== orig.rotation)
        onOverlays((all) => all.map((o) => (o.id === g.id ? { ...o, ...live } : o)))
    }
  }
  function textKey(e: React.KeyboardEvent, o: TextOverlay) {
    const step = e.shiftKey ? 0.05 : 0.01
    const d =
      e.key === "ArrowLeft"
        ? [-step, 0]
        : e.key === "ArrowRight"
          ? [step, 0]
          : e.key === "ArrowUp"
            ? [0, -step]
            : e.key === "ArrowDown"
              ? [0, step]
              : null
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault()
      onOverlays((all) => all.filter((x) => x.id !== o.id))
      onSelect(null)
      return
    }
    if (!d) return
    e.preventDefault()
    onOverlays((all) =>
      all.map((x) => (x.id === o.id ? { ...x, x: clampUnit(x.x + d[0]), y: clampUnit(x.y + d[1]) } : x)),
    )
  }

  return (
    <div ref={rootRef} className="absolute inset-0" onPointerDown={() => tool === "move" && onSelect(null)}>
      <canvas
        ref={canvasRef}
        onPointerDown={penDown}
        onPointerMove={penMove}
        onPointerUp={penUp}
        onPointerCancel={penUp}
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-full touch-none",
          tool === "pen" ? "z-30 cursor-crosshair" : "pointer-events-none",
        )}
      />
      {overlays.map((o) => {
        const f = storyFont(o.font)
        const pill = o.pill ? pillColors(o.color) : null
        return (
          <div
            key={o.id}
            data-overlay={o.id}
            role="button"
            tabIndex={0}
            aria-label={o.text || t({ en: "Text", km: "អត្ថបទ" })}
            aria-pressed={selected === o.id}
            onPointerDown={(e) => textDown(e, o)}
            onPointerMove={textMove}
            onPointerUp={textUp}
            onPointerCancel={textUp}
            onFocus={() => onSelect(o.id)}
            onKeyDown={(e) => textKey(e, o)}
            className={cn(
              "absolute z-20 max-w-[90%] cursor-grab touch-none text-center leading-[1.15] whitespace-pre-wrap outline-none select-none active:cursor-grabbing",
              selected === o.id && "ring-2 ring-white/80 ring-offset-2 ring-offset-black/30",
              !pill && "drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]",
            )}
            style={{
              left: `${o.x * 100}%`,
              top: `${o.y * 100}%`,
              transform: overlayBase(o.rotation),
              fontSize: `calc(${o.size} * 100cqw)`,
              fontFamily: f.family,
              fontWeight: f.weight,
              fontStyle: f.style,
              color: pill ? pill.fg : o.color,
              background: pill?.bg,
              padding: pill ? "0.2em 0.45em" : undefined,
              borderRadius: pill ? "0.4em" : undefined,
            }}
          >
            {o.text || <span className="opacity-60">{t({ en: "Type…", km: "សរសេរ…" })}</span>}
          </div>
        )
      })}
    </div>
  )
}

function drawStroke(ctx: CanvasRenderingContext2D, s: PenStroke, w: number, h: number) {
  ctx.strokeStyle = s.color
  ctx.fillStyle = s.color
  ctx.lineWidth = s.size * w
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  const [first, ...rest] = s.points
  if (!first) return
  if (rest.length === 0) {
    ctx.beginPath()
    ctx.arc(first[0] * w, first[1] * h, (s.size * w) / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.beginPath()
  ctx.moveTo(first[0] * w, first[1] * h)
  for (const [x, y] of rest) ctx.lineTo(x * w, y * h)
  ctx.stroke()
}

// ── Toolbar ────────────────────────────────────────────────────────

export function OverlayToolbar({
  overlays,
  onOverlays,
  selected,
  onSelect,
  strokes,
  onStrokes,
  tool,
  onTool,
  pen,
  onPen,
}: {
  overlays: TextOverlay[]
  onOverlays: (fn: (all: TextOverlay[]) => TextOverlay[]) => void
  selected: string | null
  onSelect: (id: string | null) => void
  strokes: PenStroke[]
  onStrokes: (s: PenStroke[]) => void
  tool: Tool
  onTool: (t: Tool) => void
  pen: PenStyle
  onPen: (p: PenStyle) => void
}) {
  const { t, locale } = useLocale()
  const sel = overlays.find((o) => o.id === selected) ?? null
  const patch = (p: Partial<TextOverlay>) =>
    sel && onOverlays((all) => all.map((o) => (o.id === sel.id ? { ...o, ...p } : o)))

  function addText() {
    const id = newClientId()
    // The overlay shows right away; selecting it mounts the text toolbar (fonts, colours) in a transition
    onOverlays((all) => [...all, newTextOverlay(id, all.length)])
    onTool("move")
    startTransition(() => onSelect(id))
  }

  const swatches = (value: string, onPick: (c: string) => void, label: string) => (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {STORY_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onPick(c)}
          className={cn(
            "size-7 press rounded-full border border-line-default outline-none focus-visible:shadow-focus",
            value === c && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
          )}
          style={{ background: c }}
        />
      ))}
    </div>
  )

  return (
    <div className="flex flex-col gap-3 rounded-[18px] border border-line p-3" lang={locale}>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" className="press" onClick={addText}>
          <Type /> {t({ en: "Add text", km: "បន្ថែមអត្ថបទ" })}
        </Button>
        <Button
          type="button"
          variant={tool === "pen" ? "secondary" : "outline"}
          size="sm"
          className="press"
          aria-pressed={tool === "pen"}
          onClick={() => {
            onTool(tool === "pen" ? "move" : "pen")
            onSelect(null)
          }}
        >
          <Pen /> {t({ en: "Draw", km: "គូរ" })}
        </Button>
        {strokes.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="press"
            onClick={() => onStrokes(strokes.slice(0, -1))}
          >
            <Undo2 /> {t({ en: "Undo", km: "មិនធ្វើវិញ" })}
          </Button>
        )}
      </div>

      {tool === "pen" && (
        <div className="flex animate-enter flex-col gap-2">
          {swatches(pen.color, (color) => onPen({ ...pen, color }), t({ en: "Pen colour", km: "ពណ៌ប៊ិច" }))}
          <div className="flex items-center gap-2" role="radiogroup" aria-label={t({ en: "Pen size", km: "ទំហំប៊ិច" })}>
            {PEN_SIZES.map((s, i) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={pen.size === s}
                aria-label={
                  [t({ en: "Thin", km: "ស្តើង" }), t({ en: "Medium", km: "មធ្យម" }), t({ en: "Thick", km: "ក្រាស់" })][i]
                }
                onClick={() => onPen({ ...pen, size: s })}
                className={cn(
                  "flex size-9 press items-center justify-center rounded-full outline-none focus-visible:shadow-focus",
                  pen.size === s ? "bg-brand-soft" : "hover:bg-subtle",
                )}
              >
                <span className="rounded-full bg-foreground" style={{ width: 4 + i * 5, height: 4 + i * 5 }} />
              </button>
            ))}
            {strokes.length > 0 && (
              <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => onStrokes([])}>
                {t({ en: "Clear", km: "សម្អាត" })}
              </Button>
            )}
          </div>
        </div>
      )}

      {sel && tool === "move" && (
        <div className="flex animate-enter flex-col gap-2.5">
          <textarea
            autoFocus
            rows={2}
            dir="auto"
            maxLength={200}
            value={sel.text}
            onChange={(e) => patch({ text: e.target.value })}
            placeholder={t({ en: "Type your text", km: "សរសេរអត្ថបទរបស់អ្នក" })}
            aria-label={t({ en: "Text", km: "អត្ថបទ" })}
            className="w-full resize-none rounded-[14px] border border-line-default bg-surface px-3 py-2 text-body-m outline-none focus-visible:shadow-focus"
          />
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t({ en: "Font", km: "ពុម្ពអក្សរ" })}>
            {STORY_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={sel.font === f.id}
                aria-label={f.id}
                onClick={() => patch({ font: f.id })}
                className={cn(
                  "h-9 min-w-11 press rounded-full border px-3 text-[15px] outline-none focus-visible:shadow-focus",
                  sel.font === f.id
                    ? "border-primary/50 bg-brand-soft text-on-soft"
                    : "border-line-default hover:bg-subtle",
                )}
                style={{ fontFamily: f.family, fontWeight: f.weight, fontStyle: f.style }}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={sel.pill}
              onClick={() => patch({ pill: !sel.pill })}
              className={cn(
                "h-9 press rounded-full border px-3 text-label-m outline-none focus-visible:shadow-focus",
                sel.pill ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
              )}
            >
              {t({ en: "Background", km: "ផ្ទៃខាងក្រោយ" })}
            </button>
          </div>
          {swatches(sel.color, (color) => patch({ color }), t({ en: "Text colour", km: "ពណ៌អក្សរ" }))}
          <label className="flex items-center gap-2 text-caption text-muted-foreground">
            <span className="w-14">{t({ en: "Size", km: "ទំហំ" })}</span>
            <input
              type="range"
              min={TEXT_SIZE.min}
              max={TEXT_SIZE.max}
              step={0.005}
              value={sel.size}
              onChange={(e) => patch({ size: Number(e.target.value) })}
              className="flex-1 accent-[var(--color-primary)]"
            />
          </label>
          <label className="flex items-center gap-2 text-caption text-muted-foreground">
            <span className="flex w-14 items-center gap-1">
              <RotateCw className="size-3.5" aria-hidden="true" /> {t({ en: "Rotate", km: "បង្វិល" })}
            </span>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={sel.rotation}
              onChange={(e) => patch({ rotation: Number(e.target.value) })}
              className="flex-1 accent-[var(--color-primary)]"
            />
          </label>
          <Button
            type="button"
            variant="destructive-soft"
            size="sm"
            className="press self-start"
            onClick={() => {
              onOverlays((all) => all.filter((o) => o.id !== sel.id))
              onSelect(null)
            }}
          >
            <Trash2 /> {t({ en: "Remove text", km: "ដកអត្ថបទចេញ" })}
          </Button>
          <p className="text-caption text-faint">
            {t({
              en: "Drag to move · pinch with two fingers to resize and rotate · arrow keys move",
              km: "អូសដើម្បីផ្លាស់ទី · ប្រើម្រាមដៃពីរដើម្បីពង្រីក និងបង្វិល · គ្រាប់ចុចព្រួញដើម្បីផ្លាស់ទី",
            })}
          </p>
        </div>
      )}
    </div>
  )
}

// ── Bake ───────────────────────────────────────────────────────────

const MAX_BYTES = 9.5 * 1024 * 1024

/**
 * Photo + strokes + text → JPEG File. Fonts come from the live preview elements (data-overlay)
 * so the canvas uses exactly the faces the person saw.
 */
export async function bakeStory(
  file: Blob,
  overlays: TextOverlay[],
  strokes: PenStroke[],
  frame: HTMLElement | null,
): Promise<File> {
  await document.fonts?.ready
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" })
  const { w, h } = bakeSize(bmp.width, bmp.height)
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("canvas")
  // cover-crop like the preview (object-cover)
  const scale = Math.max(w / bmp.width, h / bmp.height)
  const dw = bmp.width * scale
  const dh = bmp.height * scale
  ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh)
  bmp.close()

  for (const s of strokes) drawStroke(ctx, s, w, h)

  for (const o of overlays) {
    if (!o.text.trim()) continue
    const f = storyFont(o.font)
    const el = frame?.querySelector<HTMLElement>(`[data-overlay="${CSS.escape(o.id)}"]`)
    const family = el ? getComputedStyle(el).fontFamily : "sans-serif"
    const px = o.size * w
    ctx.font = `${f.style} ${f.weight} ${px}px ${family}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const lines = o.text.split("\n")
    const lineH = px * 1.15
    const textW = Math.max(...lines.map((l) => ctx.measureText(l).width))
    const pill = o.pill ? pillColors(o.color) : null
    ctx.save()
    ctx.translate(o.x * w, o.y * h)
    ctx.rotate((o.rotation * Math.PI) / 180)
    const blockH = lineH * lines.length
    if (pill) {
      const padX = px * 0.45
      const padY = px * 0.2
      ctx.fillStyle = pill.bg
      ctx.beginPath()
      ctx.roundRect(-textW / 2 - padX, -blockH / 2 - padY, textW + padX * 2, blockH + padY * 2, px * 0.4)
      ctx.fill()
    } else {
      ctx.shadowColor = "rgba(0,0,0,0.45)"
      ctx.shadowBlur = px * 0.12
      ctx.shadowOffsetY = px * 0.03
    }
    ctx.fillStyle = pill ? pill.fg : o.color
    lines.forEach((line, i) => ctx.fillText(line, 0, -blockH / 2 + lineH * (i + 0.5)))
    ctx.restore()
  }

  let quality = 0.9
  let blob: Blob | null = null
  for (;;) {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality))
    if (!blob || blob.size <= MAX_BYTES || quality <= 0.5) break
    quality -= 0.1
  }
  if (!blob) throw new Error("encode")
  return new File([blob], `story-${Date.now()}.jpg`, { type: "image/jpeg" })
}
