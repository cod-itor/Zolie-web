"use client"

/**
 * Photo editor (shared: posts, Clips covers, stories). Full-screen Radix dialog, so it stacks above
 * other dialogs (e.g. the composer) with its own focus trap.
 *
 *   Phones: top bar · stage · item strip · tool panel · bottom tool tabs
 *   Desktop (lg): stage + strip on the left, tools in a side panel on the right
 *
 * Edits are data (PhotoEdits per item id); the caller bakes them with renderEdited() when it uploads.
 * Preview: a ≤1280 px copy rendered through the same pipeline, at most once per animation frame.
 * Crop: drag to pan, wheel / pinch / slider to zoom, arrows + +/- on the keyboard.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import {
  Crop,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Text,
  Undo2,
  Video,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { useLocale, type Copy } from "@/lib/i18n/locale"
import {
  aspectValue,
  cropFor,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EDITS,
  FILTERS,
  orientedSize,
  renderToCanvas,
  type AspectPreset,
  type EditorItem,
  type PhotoAdjustments,
  type PhotoEdits,
} from "@/lib/media-edit"

import { usePreviewSource, type PreviewSource } from "./use-preview-source"

export interface ExtraTool {
  id: string
  label: Copy
  icon: React.ReactNode
  render: (ctx: { item: EditorItem; edits: PhotoEdits; setEdits: (e: PhotoEdits) => void }) => React.ReactNode
}

export interface PhotoEditorProps {
  open: boolean
  items: EditorItem[]
  edits: Record<string, PhotoEdits>
  onEditsChange: (next: Record<string, PhotoEdits>) => void
  /** Reorder / remove (and the result of adding). Omit for a single photo. */
  onItemsChange?: (items: EditorItem[]) => void
  /** Shows "Add" in the strip; the caller opens its own file picker and appends to `items`. */
  onAddFiles?: () => void
  initialIndex?: number
  title?: string
  /** Fix the frame (e.g. "4:5" or a story frame); hides the aspect presets */
  lockAspect?: AspectPreset
  extraTools?: ExtraTool[]
  onDone: () => void
  onCancel: () => void
}

type ToolId = "crop" | "filter" | "adjust" | "alt" | string

const ASPECT_OPTIONS: { id: AspectPreset; label: Copy }[] = [
  { id: "original", label: { en: "Original", km: "ដើម" } },
  { id: "1:1", label: { en: "1:1", km: "1:1" } },
  { id: "4:5", label: { en: "4:5", km: "4:5" } },
  { id: "16:9", label: { en: "16:9", km: "16:9" } },
]

const ADJUSTMENTS: { id: keyof PhotoAdjustments; label: Copy; min: number }[] = [
  { id: "brightness", label: { en: "Brightness", km: "ពន្លឺ" }, min: -100 },
  { id: "contrast", label: { en: "Contrast", km: "កម្រិតពណ៌" }, min: -100 },
  { id: "saturation", label: { en: "Saturation", km: "ភាពឆ្អែតពណ៌" }, min: -100 },
  { id: "warmth", label: { en: "Warmth", km: "ភាពកក់ក្តៅ" }, min: -100 },
  { id: "fade", label: { en: "Fade", km: "ស្រអាប់" }, min: 0 },
  { id: "vignette", label: { en: "Vignette", km: "គែមងងឹត" }, min: 0 },
  { id: "sharpen", label: { en: "Sharpen", km: "ច្បាស់" }, min: 0 },
]

const isImage = (it: EditorItem) => it.file.type.startsWith("image/")

/** Crop view (zoom + centre) ⇄ normalised crop rect. */
function viewFromCrop(e: PhotoEdits, ow: number, oh: number) {
  if (!e.crop) return { zoom: 1, cx: 0.5, cy: 0.5 }
  const base = cropFor(aspectValue(e.aspect, ow, oh), ow, oh, 1, 0.5, 0.5)
  const zoom = Math.max(1, Math.min(4, base.width / e.crop.width))
  return { zoom, cx: e.crop.x + e.crop.width / 2, cy: e.crop.y + e.crop.height / 2 }
}

function withView(e: PhotoEdits, ow: number, oh: number, zoom: number, cx: number, cy: number): PhotoEdits {
  const crop = cropFor(aspectValue(e.aspect, ow, oh), ow, oh, zoom, cx, cy)
  const full = crop.width > 0.999 && crop.height > 0.999
  return { ...e, crop: full ? null : crop }
}

export function PhotoEditor({
  open,
  items,
  edits,
  onEditsChange,
  onItemsChange,
  onAddFiles,
  initialIndex = 0,
  title,
  lockAspect,
  extraTools = [],
  onDone,
  onCancel,
}: PhotoEditorProps) {
  const { t, locale } = useLocale()
  const [index, setIndex] = useState(initialIndex)
  const [tool, setTool] = useState<ToolId>("crop")
  const [adjustKey, setAdjustKey] = useState<keyof PhotoAdjustments>("brightness")
  // Undo history per item (last 40 states)
  const [history, setHistory] = useState<Record<string, PhotoEdits[]>>({})
  const push = useCallback(
    (id: string, prev: PhotoEdits) => setHistory((h) => ({ ...h, [id]: [...(h[id] ?? []), prev].slice(-40) })),
    [],
  )

  const safeIndex = Math.min(index, Math.max(0, items.length - 1))
  const item = items[safeIndex] ?? null
  const image = item ? isImage(item) : false
  const fallback = useMemo<PhotoEdits>(() => ({ ...DEFAULT_EDITS, aspect: lockAspect ?? "original" }), [lockAspect])
  // Committed edits live in the parent; a continuous gesture (drag, pinch, wheel, slider) edits a local draft and
  // commits once when it ends, so the parent (e.g. the whole create form) doesn't re-render on every pointer move.
  const [draft, setDraft] = useState<{ id: string; edits: PhotoEdits } | null>(null)
  const committed: PhotoEdits = (item && edits[item.id]) || fallback
  const e: PhotoEdits = item && draft?.id === item.id ? draft.edits : committed
  const live = !!draft
  const preview = usePreviewSource(item && image ? item.file : null)
  const src = preview?.src ?? null
  const oriented = src ? orientedSize(src.width, src.height, e.rotate) : null

  const set = useCallback(
    (next: PhotoEdits, commit = true) => {
      if (!item) return
      if (!commit) {
        // Continuous: local draft only (the gesture's end commits it)
        setDraft({ id: item.id, edits: next })
        return
      }
      push(item.id, edits[item.id] ?? fallback)
      setDraft(null)
      onEditsChange({ ...edits, [item.id]: next })
    },
    [item, edits, onEditsChange, fallback, push],
  )

  /** End of a continuous change: hand the draft to the parent once. */
  const commitDraft = useCallback(() => {
    setDraft((d) => {
      if (d) onEditsChange({ ...edits, [d.id]: d.edits })
      return null
    })
  }, [edits, onEditsChange])

  /** Start of a continuous change (drag, slider): remember the committed state once for Undo. */
  const checkpoint = useCallback(() => item && push(item.id, committed), [item, committed, push])

  const canUndo = !!item && (history[item.id]?.length ?? 0) > 0
  function undo() {
    if (!item) return
    const h = history[item.id]
    const prev = h?.[h.length - 1]
    if (!prev) return
    setHistory((all) => ({ ...all, [item.id]: (all[item.id] ?? []).slice(0, -1) }))
    onEditsChange({ ...edits, [item.id]: prev })
  }
  function reset() {
    set({ ...DEFAULT_EDITS, aspect: lockAspect ?? "original", altText: e.altText })
  }

  // ── Crop helpers ──────────────────────────────────────────────
  const view = oriented ? viewFromCrop(e, oriented.w, oriented.h) : { zoom: 1, cx: 0.5, cy: 0.5 }
  const setView = (zoom: number, cx: number, cy: number, commit = false) =>
    oriented && set(withView(e, oriented.w, oriented.h, zoom, cx, cy), commit)
  const setAspect = (aspect: AspectPreset) => {
    if (!oriented) return
    set(withView({ ...e, aspect }, oriented.w, oriented.h, 1, 0.5, 0.5))
  }
  const rotate = (dir: 1 | -1) => {
    const r = (((e.rotate + dir * 90) % 360) + 360) % 360
    set({ ...e, rotate: r as PhotoEdits["rotate"], crop: null })
  }

  const tools: { id: ToolId; label: Copy; icon: React.ReactNode }[] = [
    { id: "crop", label: { en: "Crop", km: "កាត់" }, icon: <Crop className="size-5" /> },
    { id: "filter", label: { en: "Filter", km: "តម្រង" }, icon: <Sparkles className="size-5" /> },
    { id: "adjust", label: { en: "Adjust", km: "កែសម្រួល" }, icon: <SlidersHorizontal className="size-5" /> },
    { id: "alt", label: { en: "Alt text", km: "ពិពណ៌នា" }, icon: <Text className="size-5" /> },
    ...extraTools.map((x) => ({ id: x.id, label: x.label, icon: x.icon })),
  ]

  // ── Strip reorder (pointer drag + keyboard) ───────────────────
  const move = (from: number, to: number) => {
    if (!onItemsChange || from === to || to < 0 || to >= items.length) return
    const next = [...items]
    const [it] = next.splice(from, 1)
    next.splice(to, 0, it)
    onItemsChange(next)
    if (safeIndex === from) setIndex(to)
  }
  const remove = (i: number) => {
    if (!onItemsChange) return
    const next = items.filter((_, j) => j !== i)
    onItemsChange(next)
    if (next.length === 0) onCancel()
    else setIndex(Math.min(safeIndex, next.length - 1))
  }

  const heading =
    title ??
    (items.length > 1
      ? t({ en: `Edit photo ${safeIndex + 1} of ${items.length}`, km: `កែរូប ${safeIndex + 1} នៃ ${items.length}` })
      : t({ en: "Edit photo", km: "កែរូបថត" }))

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[60] flex animate-fade-in flex-col bg-[#0d0620] text-white outline-none"
          onKeyDown={(ev) => {
            if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") {
              ev.preventDefault()
              undo()
            }
          }}
        >
          {/* Top bar */}
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-white/10 px-2 sm:px-4">
            <button
              type="button"
              onClick={onCancel}
              aria-label={t({ en: "Cancel", km: "បោះបង់" })}
              className="flex size-10 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus"
            >
              <X className="size-5" />
            </button>
            <DialogPrimitive.Title lang={locale} className="min-w-0 flex-1 truncate text-title-s sm:text-title-l">
              {heading}
            </DialogPrimitive.Title>
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              aria-label={t({ en: "Undo", km: "មិនធ្វើវិញ" })}
              className="flex size-10 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-40"
            >
              <Undo2 className="size-5" />
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={!image}
              lang={locale}
              className="h-9 press rounded-full px-3 text-label-m outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-40"
            >
              {t({ en: "Reset", km: "កំណត់ឡើងវិញ" })}
            </button>
            <button
              type="button"
              onClick={onDone}
              lang={locale}
              className="h-9 press rounded-full bg-primary px-4 text-label-m text-white outline-none focus-visible:shadow-focus"
            >
              {t({ en: "Done", km: "រួចរាល់" })}
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* Stage + strip */}
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="relative min-h-0 flex-1 p-3 sm:p-6">
                {item && !image ? (
                  <div className="flex size-full flex-col items-center justify-center gap-3 text-body-m text-white/70">
                    <Video className="size-8" />
                    <span lang={locale}>
                      {t({ en: "Videos can be reordered or removed here.", km: "វីដេអូអាចប្តូរលំដាប់ ឬដកចេញនៅទីនេះ។" })}
                    </span>
                  </div>
                ) : src ? (
                  <Stage
                    src={src}
                    edits={e}
                    cropping={tool === "crop"}
                    zoom={view.zoom}
                    cx={view.cx}
                    cy={view.cy}
                    onStart={checkpoint}
                    onView={(z, x, y) => setView(z, x, y)}
                    onEnd={commitDraft}
                    live={live}
                    label={e.altText || t({ en: "Photo preview", km: "មើលរូបជាមុន" })}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    {preview?.error ? (
                      <span lang={locale} className="text-body-m text-white/70">
                        {t({ en: "This photo can’t be opened.", km: "មិនអាចបើករូបនេះបានទេ។" })}
                      </span>
                    ) : (
                      <Loader2 className="size-6 animate-spin text-white/60" />
                    )}
                  </div>
                )}
              </div>
              {(items.length > 1 || onAddFiles) && (
                <Strip
                  items={items}
                  index={safeIndex}
                  onSelect={setIndex}
                  onMove={onItemsChange ? move : undefined}
                  onRemove={onItemsChange ? remove : undefined}
                  onAdd={onAddFiles}
                />
              )}
            </div>

            {/* Tools */}
            <aside className="flex shrink-0 flex-col border-white/10 lg:w-[360px] lg:border-l">
              <div className="order-2 lg:order-1">
                <ToolTabs tools={tools} value={tool} onChange={setTool} disabled={!image} />
              </div>
              <div className="order-1 min-h-[132px] px-4 py-3 lg:order-2 lg:flex-1 lg:overflow-y-auto lg:py-5">
                {image && src && oriented && (
                  <>
                    {tool === "crop" && (
                      <div className="flex flex-col gap-4">
                        {!lockAspect && (
                          <div
                            className="flex flex-wrap gap-2"
                            role="radiogroup"
                            aria-label={t({ en: "Frame", km: "ស៊ុម" })}
                          >
                            {ASPECT_OPTIONS.map((a) => (
                              <Chip key={a.id} active={e.aspect === a.id} onClick={() => setAspect(a.id)} role="radio">
                                {t(a.label)}
                              </Chip>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <IconBtn label={t({ en: "Rotate left", km: "បង្វិលទៅឆ្វេង" })} onClick={() => rotate(-1)}>
                            <RotateCcw className="size-5" />
                          </IconBtn>
                          <IconBtn label={t({ en: "Rotate right", km: "បង្វិលទៅស្តាំ" })} onClick={() => rotate(1)}>
                            <RotateCw className="size-5" />
                          </IconBtn>
                          <IconBtn
                            label={t({ en: "Flip", km: "ត្រឡប់" })}
                            pressed={e.flipH}
                            onClick={() =>
                              set({
                                ...e,
                                flipH: !e.flipH,
                                crop: e.crop ? { ...e.crop, x: 1 - e.crop.x - e.crop.width } : null,
                              })
                            }
                          >
                            <FlipHorizontal2 className="size-5" />
                          </IconBtn>
                        </div>
                        <Slider
                          label={t({ en: "Zoom", km: "ពង្រីក" })}
                          min={100}
                          max={400}
                          value={Math.round(view.zoom * 100)}
                          display={`${view.zoom.toFixed(1)}×`}
                          onStart={checkpoint}
                          onEnd={commitDraft}
                          onChange={(v) => setView(v / 100, view.cx, view.cy)}
                        />
                        <p lang={locale} className="text-caption text-white/55">
                          {t({ en: "Drag the photo to move it in the frame.", km: "អូសរូបដើម្បីផ្លាស់ទីក្នុងស៊ុម។" })}
                        </p>
                      </div>
                    )}
                    {tool === "filter" && (
                      <div className="flex flex-col gap-4">
                        <div className="-mx-4 scrollbar-none flex gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
                          {FILTERS.map((f) => (
                            <FilterThumb
                              key={f.id}
                              src={src}
                              edits={committed}
                              filter={f.id}
                              label={locale === "km" ? f.km : f.en}
                              active={e.filter === f.id}
                              onClick={() => set({ ...e, filter: f.id, filterStrength: 100 })}
                            />
                          ))}
                        </div>
                        {e.filter !== "none" && (
                          <Slider
                            label={t({ en: "Strength", km: "កម្រិត" })}
                            min={0}
                            max={100}
                            value={e.filterStrength}
                            onStart={checkpoint}
                            onEnd={commitDraft}
                            onChange={(v) => set({ ...e, filterStrength: v }, false)}
                          />
                        )}
                      </div>
                    )}
                    {tool === "adjust" && (
                      <div className="flex flex-col gap-4">
                        <div className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
                          {ADJUSTMENTS.map((a) => (
                            <Chip
                              key={a.id}
                              active={adjustKey === a.id}
                              onClick={() => setAdjustKey(a.id)}
                              dot={e.adjust[a.id] !== 0}
                            >
                              {t(a.label)}
                            </Chip>
                          ))}
                        </div>
                        {ADJUSTMENTS.filter((a) => a.id === adjustKey).map((a) => (
                          <Slider
                            key={a.id}
                            label={t(a.label)}
                            min={a.min}
                            max={100}
                            value={e.adjust[a.id]}
                            onStart={checkpoint}
                            onEnd={commitDraft}
                            onChange={(v) => set({ ...e, adjust: { ...e.adjust, [a.id]: v } }, false)}
                            onReset={() => set({ ...e, adjust: { ...e.adjust, [a.id]: DEFAULT_ADJUSTMENTS[a.id] } })}
                          />
                        ))}
                      </div>
                    )}
                    {tool === "alt" && (
                      <label className="flex flex-col gap-2">
                        <span lang={locale} className="text-label-m">
                          {t({
                            en: "Describe this photo for people who can’t see it",
                            km: "ពិពណ៌នារូបនេះសម្រាប់អ្នកដែលមើលមិនឃើញ",
                          })}
                        </span>
                        <textarea
                          value={e.altText}
                          maxLength={300}
                          rows={3}
                          onFocus={checkpoint}
                          onChange={(ev) =>
                            item && onEditsChange({ ...edits, [item.id]: { ...e, altText: ev.target.value } })
                          }
                          className="resize-none rounded-[14px] border border-white/15 bg-white/5 px-3 py-2 text-body-m outline-none placeholder:text-white/40 focus:border-primary focus:shadow-focus"
                          placeholder={t({ en: "e.g. Sunrise over Angkor Wat", km: "ឧ. ថ្ងៃរះលើអង្គរវត្ត" })}
                        />
                      </label>
                    )}
                    {extraTools.map((x) =>
                      x.id === tool && item ? (
                        <div key={x.id}>{x.render({ item, edits: e, setEdits: (n) => set(n) })}</div>
                      ) : null,
                    )}
                  </>
                )}
              </div>
            </aside>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

// ── Stage ────────────────────────────────────────────────────────

function Stage({
  src,
  edits,
  cropping,
  zoom,
  cx,
  cy,
  onStart,
  onView,
  onEnd,
  live,
  label,
}: {
  src: PreviewSource
  edits: PhotoEdits
  cropping: boolean
  zoom: number
  cx: number
  cy: number
  onStart: () => void
  onView: (zoom: number, cx: number, cy: number) => void
  /** The gesture ended (pointer up, key up, wheel idle): commit */
  onEnd: () => void
  /** A gesture is in progress: render a smaller preview (full size again when it ends) */
  live: boolean
  label: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const latest = useRef({ edits, src })
  useEffect(() => {
    latest.current = { edits, src }
  })

  // Render at most once per animation frame, at the display size (capped) — sliders stay at 60 fps
  useEffect(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const c = canvas.current
      const b = box.current
      if (!c || !b) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      // While dragging or sliding, a ≤ 480 px preview keeps every frame well under budget (the pixel pass is
      // per-pixel JS); the full-size render follows as soon as the gesture ends.
      const maxSide = Math.min(live ? 480 : 1280, Math.max(b.clientWidth, b.clientHeight) * dpr)
      const { edits: ed, src: s } = latest.current
      renderToCanvas(c, s.bitmap, s.width, s.height, ed, maxSide)
    })
    return () => cancelAnimationFrame(frame.current)
  }, [edits, src, live])
  const wheelIdle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(wheelIdle.current), [])

  // Pan / pinch / wheel / keyboard while cropping
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const startPinch = useRef<{ d: number; zoom: number } | null>(null)
  const current = useRef({ zoom, cx, cy })
  useEffect(() => {
    current.current = { zoom, cx, cy }
  })
  const crop = edits.crop ?? { x: 0, y: 0, width: 1, height: 1 }

  function onPointerDown(ev: React.PointerEvent) {
    if (!cropping) return
    ;(ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId)
    pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    if (pointers.current.size === 1) onStart()
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      startPinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: current.current.zoom }
    }
  }
  function onPointerMove(ev: React.PointerEvent) {
    const prev = pointers.current.get(ev.pointerId)
    if (!prev || !canvas.current) return
    pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    const { zoom: z, cx: x, cy: y } = current.current
    if (pointers.current.size >= 2 && startPinch.current) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      onView(Math.min(4, Math.max(1, startPinch.current.zoom * (d / startPinch.current.d))), x, y)
      return
    }
    const r = canvas.current.getBoundingClientRect()
    const dx = ((ev.clientX - prev.x) / r.width) * crop.width
    const dy = ((ev.clientY - prev.y) / r.height) * crop.height
    onView(z, x - dx, y - dy)
  }
  function onPointerUp(ev: React.PointerEvent) {
    const had = pointers.current.delete(ev.pointerId)
    if (pointers.current.size < 2) startPinch.current = null
    if (had && pointers.current.size === 0) onEnd()
  }

  return (
    <div
      ref={box}
      className={cn(
        "relative flex size-full items-center justify-center",
        cropping && "cursor-grab active:cursor-grabbing",
      )}
      style={{ touchAction: cropping ? "none" : "auto" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={(ev) => {
        if (!cropping) return
        const { zoom: z, cx: x, cy: y } = current.current
        if (!wheelIdle.current) onStart()
        onView(Math.min(4, Math.max(1, z * (ev.deltaY < 0 ? 1.08 : 1 / 1.08))), x, y)
        clearTimeout(wheelIdle.current)
        wheelIdle.current = setTimeout(() => {
          wheelIdle.current = undefined
          onEnd()
        }, 180)
      }}
      onKeyUp={(ev) => cropping && /^(Arrow|\+|=|-)/.test(ev.key) && onEnd()}
      tabIndex={cropping ? 0 : -1}
      role={cropping ? "application" : undefined}
      aria-label={cropping ? label : undefined}
      onKeyDown={(ev) => {
        if (!cropping) return
        const { zoom: z, cx: x, cy: y } = current.current
        const step = 0.02
        const map: Record<string, [number, number, number]> = {
          ArrowLeft: [z, x - step, y],
          ArrowRight: [z, x + step, y],
          ArrowUp: [z, x, y - step],
          ArrowDown: [z, x, y + step],
          "+": [Math.min(4, z + 0.1), x, y],
          "=": [Math.min(4, z + 0.1), x, y],
          "-": [Math.max(1, z - 0.1), x, y],
        }
        const next = map[ev.key]
        if (!next) return
        ev.preventDefault()
        onView(...next)
      }}
    >
      <div className="relative max-h-full max-w-full">
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className="block max-h-[calc(100dvh-340px)] max-w-full rounded-[6px] object-contain shadow-2xl lg:max-h-[calc(100dvh-200px)]"
        />
        {cropping && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[6px] ring-1 ring-white/70">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/35" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/35" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/35" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/35" />
          </div>
        )}
      </div>
    </div>
  )
}

// ── Filter thumbnail ─────────────────────────────────────────────

function FilterThumb({
  src,
  edits,
  filter,
  label,
  active,
  onClick,
}: {
  src: PreviewSource
  edits: PhotoEdits
  filter: PhotoEdits["filter"]
  label: string
  active: boolean
  onClick: () => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { rotate, flipH, crop } = edits
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!ref.current) return
      renderToCanvas(
        ref.current,
        src.thumb,
        src.thumb.width,
        src.thumb.height,
        { ...DEFAULT_EDITS, rotate, flipH, crop, filter, filterStrength: 100 },
        160,
      )
    })
    return () => cancelAnimationFrame(id)
  }, [src, filter, rotate, flipH, crop])
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="flex w-[76px] shrink-0 press flex-col items-center gap-1.5 outline-none lg:w-auto"
    >
      <span
        className={cn(
          "block aspect-square w-full overflow-hidden rounded-[12px] ring-2 transition-shadow duration-micro",
          active ? "ring-primary" : "ring-transparent",
        )}
      >
        <canvas ref={ref} className="size-full object-cover" />
      </span>
      <span className={cn("w-full truncate text-center text-label-s", active ? "text-white" : "text-white/65")}>
        {label}
      </span>
    </button>
  )
}

// ── Strip ────────────────────────────────────────────────────────

function Strip({
  items,
  index,
  onSelect,
  onMove,
  onRemove,
  onAdd,
}: {
  items: EditorItem[]
  index: number
  onSelect: (i: number) => void
  onMove?: (from: number, to: number) => void
  onRemove?: (i: number) => void
  onAdd?: () => void
}) {
  const { t } = useLocale()
  const urls = useMemo(() => items.map((it) => URL.createObjectURL(it.file)), [items])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])
  const list = useRef<HTMLUListElement>(null)
  const drag = useRef<{ from: number; x: number; moved: boolean } | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)

  function targetIndex(clientX: number) {
    const els = [...(list.current?.querySelectorAll<HTMLElement>("[data-thumb]") ?? [])]
    let to = els.length - 1
    for (let i = 0; i < els.length; i++) {
      const r = els[i].getBoundingClientRect()
      if (clientX < r.left + r.width / 2) {
        to = i
        break
      }
    }
    return to
  }

  return (
    <div className="shrink-0 border-t border-white/10 px-3 py-2.5 sm:px-6">
      <ul
        ref={list}
        className="scrollbar-none flex items-center gap-2 overflow-x-auto py-1"
        aria-label={t({ en: "Photos", km: "រូបថត" })}
      >
        {items.map((it, i) => (
          <li
            key={it.id}
            data-thumb
            className={cn(
              "group relative shrink-0 transition-transform duration-standard ease-enter",
              dragging === i && "z-10 scale-105 opacity-80",
            )}
          >
            <button
              type="button"
              onClick={() => !drag.current?.moved && onSelect(i)}
              onPointerDown={(ev) => {
                if (!onMove) return
                drag.current = { from: i, x: ev.clientX, moved: false }
                ;(ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId)
              }}
              onPointerMove={(ev) => {
                const d = drag.current
                if (!d) return
                if (!d.moved && Math.abs(ev.clientX - d.x) > 8) {
                  d.moved = true
                  setDragging(d.from)
                }
              }}
              onPointerUp={(ev) => {
                const d = drag.current
                if (d?.moved && onMove) onMove(d.from, targetIndex(ev.clientX))
                setDragging(null)
                setTimeout(() => (drag.current = null), 0)
              }}
              onKeyDown={(ev) => {
                if (!onMove || !ev.altKey) return
                if (ev.key === "ArrowLeft") onMove(i, i - 1)
                if (ev.key === "ArrowRight") onMove(i, i + 1)
              }}
              aria-current={i === index}
              aria-label={t({ en: `Item ${i + 1}. Alt + arrows to move`, km: `ធាតុ ${i + 1}` })}
              className={cn(
                "relative block size-14 touch-none overflow-hidden rounded-[10px] bg-white/10 ring-2 transition-shadow duration-micro outline-none focus-visible:shadow-focus sm:size-16",
                i === index ? "ring-primary" : "ring-transparent",
              )}
            >
              {it.file.type.startsWith("video/") ? (
                <>
                  <video src={urls[i]} muted playsInline preload="metadata" className="size-full object-cover" />
                  <Video className="absolute right-1 bottom-1 size-3.5" />
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[i]} alt="" draggable={false} className="size-full object-cover" />
              )}
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(i)}
                aria-label={t({ en: `Remove item ${i + 1}`, km: `ដកធាតុ ${i + 1}` })}
                className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-black/80 text-white ring-1 ring-white/30 outline-none focus-visible:shadow-focus"
              >
                <X className="size-3" />
              </button>
            )}
          </li>
        ))}
        {onAdd && (
          <li className="shrink-0">
            <button
              type="button"
              onClick={onAdd}
              aria-label={t({ en: "Add more", km: "បន្ថែមទៀត" })}
              className="flex size-14 press items-center justify-center rounded-[10px] border-2 border-dashed border-white/25 text-white/70 outline-none hover:bg-white/5 focus-visible:shadow-focus sm:size-16"
            >
              <ImagePlus className="size-5" />
            </button>
          </li>
        )}
      </ul>
    </div>
  )
}

// ── Small controls ───────────────────────────────────────────────

function ToolTabs({
  tools,
  value,
  onChange,
  disabled,
}: {
  tools: { id: ToolId; label: Copy; icon: React.ReactNode }[]
  value: ToolId
  onChange: (id: ToolId) => void
  disabled?: boolean
}) {
  const { t, locale } = useLocale()
  return (
    <div
      role="tablist"
      aria-label={t({ en: "Tools", km: "ឧបករណ៍" })}
      className="flex border-t border-white/10 lg:border-t-0 lg:border-b"
      onKeyDown={(ev) => {
        const i = tools.findIndex((x) => x.id === value)
        if (ev.key === "ArrowRight") onChange(tools[(i + 1) % tools.length].id)
        if (ev.key === "ArrowLeft") onChange(tools[(i - 1 + tools.length) % tools.length].id)
      }}
    >
      {tools.map((x) => (
        <button
          key={x.id}
          type="button"
          role="tab"
          aria-selected={value === x.id}
          tabIndex={value === x.id ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(x.id)}
          lang={locale}
          className={cn(
            "relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-label-s transition-colors duration-micro outline-none focus-visible:bg-white/10 disabled:opacity-40",
            value === x.id ? "text-white" : "text-white/55 hover:text-white/85",
          )}
        >
          {x.icon}
          <span className="max-w-full truncate px-1">{t(x.label)}</span>
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary transition-transform duration-standard ease-enter lg:top-auto lg:bottom-0",
              value === x.id ? "scale-x-100" : "scale-x-0",
            )}
          />
        </button>
      ))}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
  role,
  dot,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  role?: string
  dot?: boolean
}) {
  const { locale } = useLocale()
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "radio" ? active : undefined}
      aria-pressed={role ? undefined : active}
      onClick={onClick}
      lang={locale}
      className={cn(
        "relative h-9 shrink-0 press rounded-full px-3.5 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
        active ? "bg-white text-ink" : "bg-white/10 text-white hover:bg-white/15",
      )}
    >
      {children}
      {dot && <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary" aria-hidden="true" />}
    </button>
  )
}

function IconBtn({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string
  onClick: () => void
  pressed?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex size-11 press items-center justify-center rounded-full transition-colors duration-micro outline-none focus-visible:shadow-focus",
        pressed ? "bg-white text-ink" : "bg-white/10 hover:bg-white/15",
      )}
    >
      {children}
    </button>
  )
}

function Slider({
  label,
  min,
  max,
  value,
  display,
  onStart,
  onEnd,
  onChange,
  onReset,
}: {
  label: string
  min: number
  max: number
  value: number
  display?: string
  onStart: () => void
  /** The drag / key press ended: commit */
  onEnd?: () => void
  onChange: (v: number) => void
  onReset?: () => void
}) {
  const { t, locale } = useLocale()
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-center justify-between text-label-m">
        <span lang={locale}>{label}</span>
        <span className="flex items-center gap-2">
          <span className="text-white/70 tabular-nums">{display ?? Math.round(value)}</span>
          {onReset && value !== 0 && (
            <button
              type="button"
              onClick={(ev) => {
                ev.preventDefault()
                onReset()
              }}
              className="text-label-s text-white/60 underline-offset-2 hover:underline"
            >
              {t({ en: "Reset", km: "កំណត់ឡើងវិញ" })}
            </button>
          )}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onPointerDown={onStart}
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
        onKeyDown={(ev) => ev.key.startsWith("Arrow") && !ev.repeat && onStart()}
        onKeyUp={(ev) => ev.key.startsWith("Arrow") && onEnd?.()}
        onBlur={onEnd}
        onChange={(ev) => onChange(Number(ev.target.value))}
        className="h-6 w-full cursor-pointer accent-[var(--color-primary)]"
      />
    </label>
  )
}
