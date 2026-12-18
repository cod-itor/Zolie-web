"use client"

/**
 * New story (Figma: Create story): a photo / video (uploaded right away with uploadMedia(file, "story"))
 * or a text story on a background; up to 3 stickers (one of each kind) you drag into place;
 * audience everyone | close friends. POST /stories with an Idempotency-Key, then the rings refresh.
 */
import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { Check, Globe, ImagePlus, Loader2, RotateCcw, SlidersHorizontal, Star, Type, X } from "lucide-react"
import { toast } from "sonner"

import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { api, errorMessage } from "@/lib/api"
import { keys } from "@/lib/api/keys"
import { newClientId } from "@/lib/api/optimistic"
import { kindOf, uploadMedia } from "@/lib/api/upload"
import { useMe } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { StickerType } from "@/types/api"

import type { PenStyle, Tool } from "./story-editor"
import { StorySticker } from "./story-sticker"
import { useNow } from "./use-now"
import { DEFAULT_EDITS, hasPixelEdits, type PhotoEdits } from "@/lib/media-edit/types"
import {
  clampUnit,
  DEFAULT_COUNTDOWN_MS,
  defaultStickerPosition,
  MAX_STICKERS,
  STICKER_OPTION_MAX,
  STICKER_PROMPT_MAX,
  stickerProblem,
  STORY_BACKGROUNDS,
  storyBackground,
  toStickerRequest,
  PEN_SIZES,
  type PenStroke,
  type StickerDraft,
  type TextOverlay,
} from "./story-utils"

type EditorModule = typeof import("./story-editor")

/** Wall clock for event handlers (kept out of render) */
const nowMs = () => Date.now()

const PHOTO_ID = "story-photo"
// Crop / filters / adjust — A's shared editor, loaded only when opened
const PhotoEditor = dynamic(() => import("@/components/media-editor/photo-editor").then((m) => m.PhotoEditor), {
  ssr: false,
})

type Mode = "media" | "text"
const TEXT_MAX = 500

const STICKER_KINDS: { type: StickerType; label: Copy }[] = [
  { type: "question", label: { en: "Question", km: "សំណួរ" } },
  { type: "emoji_slider", label: { en: "Emoji slider", km: "ស្លាយអារម្មណ៍" } },
  { type: "countdown", label: { en: "Countdown", km: "រាប់ថយក្រោយ" } },
  { type: "poll", label: { en: "Poll", km: "ការបោះឆ្នោត" } },
  { type: "quiz", label: { en: "Quiz", km: "សំណួរប្រកួត" } },
  { type: "link", label: { en: "Link", km: "តំណ" } },
]
const SLIDER_EMOJIS = ["😍", "🔥", "🌶️", "😂", "🙏", "💜"]
const COUNTDOWN_OPTIONS = [1, 3, 6, 12, 23].map((h) => h * 3_600_000)

const newSticker = (type: StickerType, index: number): StickerDraft => ({
  type,
  prompt: type === "question" ? "Ask me anything" : "",
  emoji: type === "emoji_slider" ? "😍" : "",
  endsInMs: DEFAULT_COUNTDOWN_MS,
  ...defaultStickerPosition(index),
  options: type === "poll" ? ["Yes", "No"] : ["", ""],
  correctOption: 0,
  url: "",
})

export function CreateStory() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const me = useMe()
  const { mutate } = useSWRConfig()
  const now = useNow()
  // Back to where you came from (or Home when the creator was opened directly)
  const close = () => (window.history.length > 1 ? router.back() : router.push("/home"))

  const [mode, setMode] = useState<Mode>("media")
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [mediaId, setMediaId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<unknown>(null)
  const abort = useRef<AbortController | null>(null)

  const [text, setText] = useState("")
  const [background, setBackground] = useState<string>("sunrise")
  const [stickers, setStickers] = useState<StickerDraft[]>([])
  const [audience, setAudience] = useState<"everyone" | "close_friends">("everyone")
  const [posting, setPosting] = useState(false)
  const [idempotencyKey] = useState(newClientId)
  const fileRef = useRef<HTMLInputElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  // Photo editor (text + pen), loaded with import() when a photo is picked
  const [editor, setEditor] = useState<EditorModule | null>(null)
  // A's photo editor (crop / filters / adjust); the rendered result is what text + drawing go on
  const [photoEdits, setPhotoEdits] = useState<PhotoEdits>(DEFAULT_EDITS)
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false)
  const [edited, setEdited] = useState<{ file: File; url: string } | null>(null)
  const [rendering, setRendering] = useState(false)
  useEffect(() => () => void (edited && URL.revokeObjectURL(edited.url)), [edited])
  const [overlays, setOverlays] = useState<TextOverlay[]>([])
  const [strokes, setStrokes] = useState<PenStroke[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>("move")
  const [pen, setPen] = useState<PenStyle>({ color: "#ffffff", size: PEN_SIZES[1] })
  const editOverlays = (fn: (all: TextOverlay[]) => TextOverlay[]) => setOverlays(fn)

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])
  useEffect(() => () => abort.current?.abort(), [])

  async function pick(f: File | undefined) {
    if (!f) return
    const k = kindOf(f)
    if (k !== "image" && k !== "video") {
      toast.error(t({ en: "Choose a photo or a video", km: "សូមជ្រើសរូបថត ឬវីដេអូ" }))
      return
    }
    abort.current?.abort()
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setMediaId(null)
    setUploadError(null)
    setProgress(0)
    setPhotoEdits(DEFAULT_EDITS)
    setEdited(null)
    if (k === "image") {
      // Photos are edited locally and uploaded on Share (baked with text + drawing)
      if (!editor) void import("./story-editor").then((m) => setEditor(m))
      return
    }
    setOverlays([])
    setStrokes([])
    setSelected(null)
    setTool("move")
    const ctrl = new AbortController()
    abort.current = ctrl
    try {
      const up = await uploadMedia(f, "story", { onProgress: setProgress, signal: ctrl.signal })
      if (!ctrl.signal.aborted) setMediaId(up.mediaId)
    } catch (e) {
      if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return
      setUploadError(e)
      toast.error(t({ en: "Upload failed", km: "ការផ្ទុកឡើងបរាជ័យ" }), { description: errorMessage(e, locale) })
    }
  }

  // Render A's edits (crop / filter / adjust, EXIF stripped) once on Done; text + drawing go on top
  async function applyPhotoEdits() {
    setPhotoEditorOpen(false)
    if (!file) return
    if (!hasPixelEdits(photoEdits)) return setEdited(null)
    setRendering(true)
    try {
      const { renderEdited } = await import("@/lib/media-edit")
      const out = await renderEdited(file, photoEdits)
      setEdited({ file: out, url: URL.createObjectURL(out) })
    } catch (e) {
      toast.error(t({ en: "Couldn’t apply the edits", km: "មិនអាចអនុវត្តការកែបានទេ" }), {
        description: errorMessage(e, locale),
      })
    } finally {
      setRendering(false)
    }
  }

  function clearMedia() {
    abort.current?.abort()
    setPhotoEdits(DEFAULT_EDITS)
    setEdited(null)
    setOverlays([])
    setStrokes([])
    setSelected(null)
    setTool("move")
    setFile(null)
    setPreview(null)
    setMediaId(null)
    setUploadError(null)
    setProgress(0)
  }

  function toggleSticker(type: StickerType) {
    setStickers((all) =>
      all.some((s) => s.type === type)
        ? all.filter((s) => s.type !== type)
        : all.length >= MAX_STICKERS
          ? all
          : [...all, newSticker(type, all.length)],
    )
  }
  const updateSticker = (type: StickerType, patch: Partial<StickerDraft>) =>
    setStickers((all) => all.map((s) => (s.type === type ? { ...s, ...patch } : s)))

  // Drag a sticker on the preview; positions are 0–1 like the API. While dragging only the element's
  // transform moves (one write per frame); x / y are committed to state once, on release.
  const STICKER_BASE = "translate(-50%,-50%) scale(0.72)"
  const drag = useRef<{
    type: StickerType
    id: number
    el: HTMLElement
    x0: number
    y0: number
    dx: number
    dy: number
    w: number
    h: number
    raf: number
  } | null>(null)
  function onStickerPointerDown(e: React.PointerEvent, type: StickerType) {
    e.preventDefault()
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const box = stage.current?.getBoundingClientRect()
    if (!box) return
    drag.current = {
      type,
      id: e.pointerId,
      el,
      x0: e.clientX,
      y0: e.clientY,
      dx: 0,
      dy: 0,
      w: box.width,
      h: box.height,
      raf: 0,
    }
  }
  function onStickerPointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    d.dx = e.clientX - d.x0
    d.dy = e.clientY - d.y0
    if (d.raf) return
    d.raf = requestAnimationFrame(() => {
      d.raf = 0
      d.el.style.transform = `translate3d(${d.dx}px,${d.dy}px,0) ${STICKER_BASE}`
    })
  }
  function endDrag() {
    const d = drag.current
    drag.current = null
    if (!d) return
    cancelAnimationFrame(d.raf)
    d.el.style.transform = STICKER_BASE
    const s0 = stickers.find((x) => x.type === d.type)
    if (!s0 || (d.dx === 0 && d.dy === 0)) return
    updateSticker(d.type, { x: clampUnit(s0.x + d.dx / d.w), y: clampUnit(s0.y + d.dy / d.h) })
  }

  const isPhoto = !!file && kindOf(file) === "image"
  const uploading = mode === "media" && !!file && !isPhoto && !mediaId && !uploadError
  const problems = stickers.map(stickerProblem).filter(Boolean)
  const contentReady = mode === "media" ? (isPhoto ? !!editor : !!mediaId) : text.trim().length > 0
  const canShare = contentReady && problems.length === 0 && !posting

  async function share() {
    if (!canShare) return
    setPosting(true)
    try {
      let storyMediaId = mediaId
      if (mode === "media" && isPhoto && file && editor) {
        // A's photo editor (crop / filters → renderEdited) plugs in here once it ships; then bake text + drawing
        setSelected(null)
        const baked = await editor.bakeStory(edited?.file ?? file, overlays, strokes, stage.current)
        setProgress(0)
        const up = await uploadMedia(baked, "story", { onProgress: setProgress })
        storyMediaId = up.mediaId
      }
      const sentAt = nowMs()
      await api.stories.create(
        {
          ...(mode === "media"
            ? { mediaId: storyMediaId as string }
            : { text: text.trim(), textBackground: background }),
          audience,
          ...(stickers.length ? { stickers: stickers.map((s) => toStickerRequest(s, sentAt)) } : {}),
        },
        idempotencyKey,
      )
      void mutate(keys.storyRings)
      void mutate(keys.userStories(me.id))
      toast.success(
        audience === "close_friends"
          ? t({ en: "Shared with close friends", km: "បានចែករំលែកជាមួយមិត្តជិតស្និទ្ធ" })
          : t({ en: "Your story is live", km: "រឿងរបស់អ្នកបានបង្ហោះហើយ" }),
      )
      router.push("/home")
    } catch (e) {
      setPosting(false)
      toast.error(t({ en: "Couldn’t share your story", km: "មិនអាចចែករំលែករឿងរបស់អ្នកបានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  const bg = storyBackground(background)
  const isVideo = file?.type.startsWith("video/")

  return (
    // Immersive: the same ink stage as the story viewer (dark tokens for everything inside)
    <div lang={locale} className="dark min-h-dvh bg-ink text-foreground">
      <Link
        href="/home"
        className="absolute top-6 left-8 hidden items-center gap-2.5 text-white md:flex"
        aria-label="Zolie home"
      >
        <LogoMark className="size-9" />
        <span className="text-[28px] leading-9 font-bold tracking-[-0.04em]">zolie</span>
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label={t({ en: "Close", km: "បិទ" })}
        className="absolute top-5 right-6 z-20 hidden size-11 press items-center justify-center rounded-full text-white outline-none hover:bg-white/10 focus-visible:shadow-focus md:flex"
      >
        <X className="size-6" />
      </button>
      <header className="flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 md:hidden">
        <h1 className="text-title-l">{t({ en: "New story", km: "រឿងថ្មី" })}</h1>
        <button
          type="button"
          onClick={close}
          aria-label={t({ en: "Close", km: "បិទ" })}
          className="flex size-11 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus"
        >
          <X className="size-5" />
        </button>
      </header>

      <div className="mx-auto flex flex-col items-center gap-6 px-4 pb-10 md:flex-row md:items-start md:justify-center md:gap-10 md:px-8 md:pt-[72px]">
        {/* Preview (stickers are draggable here) */}
        <div
          ref={stage}
          onPointerMove={onStickerPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={cn(
            "[container-type:inline-size] relative aspect-[9/16] w-[min(100%,300px)] shrink-0 touch-none overflow-hidden rounded-[22px] bg-ink-raised md:h-[min(760px,calc(100dvh-112px))] md:w-auto md:rounded-[28px]",
            mode === "text" && bg.className,
          )}
          style={mode === "text" && bg.color ? { background: bg.color } : undefined}
        >
          {mode === "media" ? (
            preview ? (
              isVideo ? (
                <video
                  src={preview}
                  muted
                  loop
                  autoPlay
                  playsInline
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                <img
                  key={edited?.url ?? preview}
                  src={edited?.url ?? preview}
                  alt={t({ en: "Story preview", km: "មើលរឿងជាមុន" })}
                  className="absolute inset-0 size-full animate-fade-in object-cover"
                />
              )
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80 outline-none hover:text-white focus-visible:shadow-focus"
              >
                <span className="flex size-16 items-center justify-center rounded-full bg-white/10">
                  <ImagePlus className="size-7" aria-hidden="true" />
                </span>
                <span className="text-title-m">{t({ en: "Add a photo or video", km: "បន្ថែមរូបថត ឬវីដេអូ" })}</span>
              </button>
            )
          ) : (
            <p
              dir="auto"
              className={cn(
                "absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-h3 font-bold [overflow-wrap:anywhere] whitespace-pre-line text-white drop-shadow",
                !text.trim() && "text-white/60",
              )}
            >
              {text.trim() || t({ en: "Type something", km: "សរសេរអ្វីមួយ" })}
            </p>
          )}

          {mode === "media" && isPhoto && editor && (
            <editor.OverlayLayer
              overlays={overlays}
              onOverlays={editOverlays}
              strokes={strokes}
              onStrokes={setStrokes}
              selected={selected}
              onSelect={setSelected}
              tool={tool}
              pen={pen}
            />
          )}

          {stickers.map((s) => (
            <div
              key={s.type}
              onPointerDown={(e) => onStickerPointerDown(e, s.type)}
              className="absolute cursor-grab active:cursor-grabbing"
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, transform: "translate(-50%,-50%) scale(0.72)" }}
            >
              <div className="animate-scale-in">
                <StorySticker
                  preview
                  sticker={{
                    type: s.type,
                    prompt: s.prompt || (s.type === "countdown" ? t({ en: "Countdown", km: "រាប់ថយក្រោយ" }) : null),
                    emoji: s.emoji || null,
                    endsAt: new Date(now + s.endsInMs).toISOString(),
                    options: s.options.map((text, index) => ({
                      index,
                      text: text || "…",
                      voteCount: null,
                      percent: null,
                    })),
                    url: s.url || null,
                  }}
                  className="pointer-events-none"
                />
              </div>
            </div>
          ))}

          {mode === "media" && preview && (
            <>
              <div className="absolute top-3 right-3 flex gap-2">
                <Button
                  variant="glass"
                  size="icon-sm"
                  className="bg-black/40"
                  aria-label={t({ en: "Remove", km: "ដកចេញ" })}
                  onClick={clearMedia}
                >
                  <X />
                </Button>
              </div>
              <div className="absolute inset-x-3 bottom-3 text-white" aria-live="polite">
                {isPhoto ? (
                  posting ? (
                    <span className="block h-1.5 overflow-hidden rounded-full bg-white/30">
                      <span
                        className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
                        style={{ transform: `scaleX(${progress})` }}
                      />
                    </span>
                  ) : null
                ) : uploadError ? (
                  <Button size="sm" variant="glass" className="bg-black/50" onClick={() => file && void pick(file)}>
                    <RotateCcw /> {t({ en: "Retry upload", km: "ផ្ទុកឡើងម្តងទៀត" })}
                  </Button>
                ) : mediaId ? (
                  <span className="inline-flex animate-fade-in items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-label-s">
                    <Check className="size-3.5" aria-hidden="true" /> {t({ en: "Ready", km: "រួចរាល់" })}
                  </span>
                ) : (
                  <span className="block h-1.5 overflow-hidden rounded-full bg-white/30">
                    <span
                      className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
                      style={{ transform: `scaleX(${progress})` }}
                    />
                  </span>
                )}
              </div>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="sr-only"
            aria-label={t({ en: "Choose photo or video", km: "ជ្រើសរូបថត ឬវីដេអូ" })}
            onChange={(e) => {
              void pick(e.target.files?.[0])
              e.target.value = ""
            }}
          />
        </div>

        <div className="flex w-full max-w-[440px] min-w-0 flex-col gap-5 md:max-h-[calc(100dvh-112px)] md:overflow-y-auto md:rounded-[28px] md:bg-ink-raised md:p-6">
          <h1 className="hidden text-title-l md:block">{t({ en: "New story", km: "រឿងថ្មី" })}</h1>
          <SegmentedTabs
            ariaLabel={t({ en: "Story type", km: "ប្រភេទរឿង" })}
            value={mode}
            onChange={setMode}
            className="self-start"
            items={[
              {
                id: "media",
                label: (
                  <>
                    <ImagePlus className="size-4" aria-hidden="true" /> {t({ en: "Photo / video", km: "រូបថត / វីដេអូ" })}
                  </>
                ),
                lang: locale,
              },
              {
                id: "text",
                label: (
                  <>
                    <Type className="size-4" aria-hidden="true" /> {t({ en: "Text", km: "អត្ថបទ" })}
                  </>
                ),
                lang: locale,
              },
            ]}
          />

          {mode === "media" ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="press" onClick={() => fileRef.current?.click()}>
                <ImagePlus />{" "}
                {preview
                  ? t({ en: "Change photo or video", km: "ប្តូររូបថត ឬវីដេអូ" })
                  : t({ en: "Choose photo or video", km: "ជ្រើសរូបថត ឬវីដេអូ" })}
              </Button>
              {isPhoto && (
                <Button
                  variant="outline"
                  className="press"
                  disabled={rendering}
                  onClick={() => setPhotoEditorOpen(true)}
                >
                  {rendering ? <Loader2 className="animate-spin" /> : <SlidersHorizontal />}{" "}
                  {t({ en: "Edit photo", km: "កែរូបថត" })}
                </Button>
              )}
            </div>
          ) : null}
          {file && isPhoto && photoEditorOpen && (
            <PhotoEditor
              open
              items={[{ id: PHOTO_ID, file }]}
              edits={{ [PHOTO_ID]: photoEdits }}
              onEditsChange={(r) => r[PHOTO_ID] && setPhotoEdits(r[PHOTO_ID])}
              title={t({ en: "Edit photo", km: "កែរូបថត" })}
              onCancel={() => setPhotoEditorOpen(false)}
              onDone={() => void applyPhotoEdits()}
            />
          )}
          {mode === "media" && isPhoto && editor ? (
            <editor.OverlayToolbar
              overlays={overlays}
              onOverlays={editOverlays}
              selected={selected}
              onSelect={setSelected}
              strokes={strokes}
              onStrokes={setStrokes}
              tool={tool}
              onTool={setTool}
              pen={pen}
              onPen={setPen}
            />
          ) : mode === "media" && file && !isPhoto ? (
            <p className="text-caption text-faint">
              {t({
                en: "Text and drawing work on photos. Videos are shared as they are.",
                km: "អត្ថបទ និងការគូរ ប្រើបានលើរូបថត។ វីដេអូត្រូវបានចែករំលែកដូចដើម។",
              })}
            </p>
          ) : mode === "media" ? null : (
            <div className="flex flex-col gap-3">
              <label htmlFor="story-text" className="sr-only">
                {t({ en: "Story text", km: "អត្ថបទរឿង" })}
              </label>
              <textarea
                id="story-text"
                rows={3}
                dir="auto"
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
                placeholder={t({ en: "What’s on your mind?", km: "តើអ្នកកំពុងគិតអ្វី?" })}
                className="w-full resize-none rounded-[16px] border border-line-default bg-surface px-4 py-3 text-body-l outline-none focus-visible:shadow-focus"
              />
              <div className="flex items-center justify-between">
                <div className="flex gap-2" role="radiogroup" aria-label={t({ en: "Background", km: "ផ្ទៃខាងក្រោយ" })}>
                  {STORY_BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={background === b.id}
                      aria-label={b.id}
                      onClick={() => setBackground(b.id)}
                      className={cn(
                        "size-8 press rounded-full outline-none focus-visible:shadow-focus",
                        b.className,
                        background === b.id && "ring-[3px] ring-primary ring-offset-2 ring-offset-surface",
                      )}
                    />
                  ))}
                </div>
                <span className="text-caption text-faint tabular-nums">
                  {text.length} / {TEXT_MAX}
                </span>
              </div>
            </div>
          )}

          <fieldset>
            <legend className="mb-3 text-body-m text-muted-foreground">
              {t({
                en: `Stickers (up to ${MAX_STICKERS}) · drag them on the preview`,
                km: `ស្ទីគ័រ (រហូតដល់ ${MAX_STICKERS}) · អូសវានៅលើរូប`,
              })}
            </legend>
            <div className="flex flex-wrap gap-2">
              {STICKER_KINDS.map((s) => {
                const on = stickers.some((x) => x.type === s.type)
                return (
                  <button
                    key={s.type}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleSticker(s.type)}
                    className={cn(
                      "flex h-10 press items-center gap-1.5 rounded-full border px-4 text-label-l transition-colors duration-micro outline-none focus-visible:shadow-focus",
                      on ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
                    )}
                  >
                    {t(s.label)} {on && <Check className="size-4 animate-pop" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 flex flex-col gap-3">
              {stickers.map((s) => (
                <StickerFields key={s.type} draft={s} onChange={(p) => updateSticker(s.type, p)} />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-body-m text-muted-foreground">
              {t({ en: "Share with", km: "ចែករំលែកជាមួយ" })}
            </legend>
            <RadioGroup value={audience} onValueChange={(v) => setAudience(v as typeof audience)} className="gap-2">
              {(
                [
                  {
                    v: "everyone",
                    icon: Globe,
                    title: { en: "Everyone", km: "គ្រប់គ្នា" },
                    desc: {
                      en: "Your followers and people who can see your profile",
                      km: "អ្នកតាមដាន និងអ្នកដែលអាចមើលប្រវត្តិរូបរបស់អ្នក",
                    },
                    tone: "bg-subtle text-foreground",
                  },
                  {
                    v: "close_friends",
                    icon: Star,
                    title: { en: "Close friends", km: "មិត្តជិតស្និទ្ធ" },
                    desc: { en: "Only your close friends list · green ring", km: "តែបញ្ជីមិត្តជិតស្និទ្ធ · រង្វង់បៃតង" },
                    tone: "bg-[#22c55e] text-white",
                  },
                ] as const
              ).map((o) => (
                <label
                  key={o.v}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[18px] border p-3.5 transition-colors duration-micro has-focus-visible:shadow-focus",
                    audience === o.v ? "border-transparent bg-brand-soft" : "border-line hover:bg-subtle",
                  )}
                >
                  <span className={cn("flex size-10 items-center justify-center rounded-full", o.tone)}>
                    <o.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-title-s">{t(o.title)}</span>
                    <span className="block text-caption text-faint">{t(o.desc)}</span>
                  </span>
                  <RadioGroupItem value={o.v} aria-label={t(o.title)} />
                </label>
              ))}
            </RadioGroup>
            <p className="mt-3 text-caption text-faint">
              {t({
                en: "Disappears after 24 hours. Replies arrive in Messages.",
                km: "បាត់ក្រោយ 24 ម៉ោង។ ការឆ្លើយតបនឹងមកក្នុងសារ។",
              })}
            </p>
          </fieldset>

          <div className="mt-auto flex justify-end">
            <Button size="lg" className="press" disabled={!canShare} onClick={() => void share()}>
              {posting ? <Loader2 className="animate-spin" /> : audience === "close_friends" ? <Star /> : <Globe />}
              {uploading
                ? t({ en: `Uploading ${Math.round(progress * 100)}%`, km: `កំពុងផ្ទុក ${Math.round(progress * 100)}%` })
                : audience === "close_friends"
                  ? t({ en: "Share to close friends", km: "ចែករំលែកទៅមិត្តជិតស្និទ្ធ" })
                  : t({ en: "Share to story", km: "ចែករំលែកទៅរឿង" })}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function StickerFields({ draft, onChange }: { draft: StickerDraft; onChange: (p: Partial<StickerDraft>) => void }) {
  const { t } = useLocale()
  const problem = stickerProblem(draft)
  const label = STICKER_KINDS.find((k) => k.type === draft.type)!.label
  const input =
    "h-10 min-w-0 flex-1 rounded-full border border-line-default bg-surface px-4 text-body-m outline-none focus-visible:shadow-focus"
  return (
    <div className="flex animate-enter flex-col gap-2 rounded-[18px] border border-line p-3">
      <span className="text-label-m text-muted-foreground">{t(label)}</span>
      {draft.type === "emoji_slider" && (
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label={t({ en: "Slider emoji", km: "អារម្មណ៍ស្លាយ" })}
        >
          {SLIDER_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={draft.emoji === e}
              onClick={() => onChange({ emoji: e })}
              className={cn(
                "flex size-9 press items-center justify-center rounded-full text-[20px] outline-none focus-visible:shadow-focus",
                draft.emoji === e ? "bg-brand-soft ring-2 ring-primary" : "hover:bg-subtle",
              )}
            >
              {e}
            </button>
          ))}
        </div>
      )}
      <input
        value={draft.prompt}
        dir="auto"
        maxLength={STICKER_PROMPT_MAX}
        onChange={(e) => onChange({ prompt: e.target.value })}
        placeholder={
          draft.type === "question"
            ? t({ en: "Ask me anything", km: "សួរខ្ញុំអ្វីក៏បាន" })
            : draft.type === "countdown"
              ? t({ en: "What are you counting down to?", km: "តើអ្នករាប់ថយក្រោយទៅអ្វី?" })
              : draft.type === "quiz"
                ? t({ en: "Your quiz question", km: "សំណួរប្រកួតរបស់អ្នក" })
                : draft.type === "link"
                  ? t({ en: "Button text (optional)", km: "អត្ថបទប៊ូតុង (ស្រេចចិត្ត)" })
                  : t({ en: "Question (optional)", km: "សំណួរ (ស្រេចចិត្ត)" })
        }
        aria-label={t({ en: "Sticker text", km: "អត្ថបទស្ទីគ័រ" })}
        className={input}
      />
      {(draft.type === "poll" || draft.type === "quiz") && (
        <div className="flex flex-col gap-1.5" role={draft.type === "quiz" ? "radiogroup" : undefined}>
          {draft.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              {draft.type === "quiz" && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={draft.correctOption === i}
                  aria-label={t({ en: `Choice ${i + 1} is right`, km: `ជម្រើសទី ${i + 1} ត្រឹមត្រូវ` })}
                  onClick={() => onChange({ correctOption: i })}
                  className={cn(
                    "flex size-9 shrink-0 press items-center justify-center rounded-full border outline-none focus-visible:shadow-focus",
                    draft.correctOption === i ? "border-[#22c55e] bg-[#22c55e] text-white" : "border-line-default",
                  )}
                >
                  {draft.correctOption === i && <Check className="size-4" aria-hidden="true" />}
                </button>
              )}
              <input
                value={o}
                dir="auto"
                maxLength={STICKER_OPTION_MAX}
                onChange={(e) => onChange({ options: draft.options.map((x, k) => (k === i ? e.target.value : x)) })}
                placeholder={t({ en: `Choice ${i + 1}`, km: `ជម្រើសទី ${i + 1}` })}
                aria-label={t({ en: `Choice ${i + 1}`, km: `ជម្រើសទី ${i + 1}` })}
                className={input}
              />
              {draft.options.length > 2 && (
                <button
                  type="button"
                  aria-label={t({ en: "Remove choice", km: "ដកជម្រើសចេញ" })}
                  onClick={() =>
                    onChange({
                      options: draft.options.filter((_, k) => k !== i),
                      correctOption:
                        draft.correctOption >= i && draft.correctOption > 0
                          ? draft.correctOption - 1
                          : draft.correctOption,
                    })
                  }
                  className="flex size-9 shrink-0 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          {draft.options.length < 4 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => onChange({ options: [...draft.options, ""] })}
            >
              {t({ en: "Add choice", km: "បន្ថែមជម្រើស" })}
            </Button>
          )}
        </div>
      )}
      {draft.type === "link" && (
        <input
          value={draft.url}
          type="url"
          inputMode="url"
          maxLength={500}
          onChange={(e) => onChange({ url: e.target.value })}
          placeholder="https://"
          aria-label={t({ en: "Link address", km: "អាសយដ្ឋានតំណ" })}
          className={input}
        />
      )}
      {draft.type === "countdown" && (
        <label className="flex items-center gap-2 text-body-s text-muted-foreground">
          {t({ en: "Ends in", km: "បញ្ចប់ក្នុង" })}
          <select
            value={draft.endsInMs}
            onChange={(e) => onChange({ endsInMs: Number(e.target.value) })}
            className="h-9 rounded-full border border-line-default bg-surface px-3 text-body-s outline-none focus-visible:shadow-focus"
          >
            {COUNTDOWN_OPTIONS.map((ms) => (
              <option key={ms} value={ms}>
                {t({ en: `${ms / 3_600_000} h`, km: `${ms / 3_600_000} ម៉ោង` })}
              </option>
            ))}
          </select>
        </label>
      )}
      {problem && (
        <p role="alert" className="text-caption text-danger">
          {problem === "prompt"
            ? t({ en: "Add the sticker text.", km: "សូមបន្ថែមអត្ថបទស្ទីគ័រ។" })
            : problem === "emoji"
              ? t({ en: "Pick an emoji.", km: "សូមជ្រើសអារម្មណ៍។" })
              : problem === "options"
                ? t({ en: "Add 2 to 4 choices (up to 40 characters).", km: "បន្ថែមជម្រើស ២ ដល់ ៤ (មិនលើស ៤០ តួ)។" })
                : problem === "correct"
                  ? t({ en: "Mark the right answer.", km: "សូមសម្គាល់ចម្លើយត្រឹមត្រូវ។" })
                  : problem === "url"
                    ? t({ en: "Enter a link starting with https://", km: "បញ្ចូលតំណដែលចាប់ផ្តើមដោយ https://" })
                    : t({ en: "The countdown must end within 24 hours.", km: "ការរាប់ថយក្រោយត្រូវបញ្ចប់ក្នុង 24 ម៉ោង។" })}
        </p>
      )}
    </div>
  )
}
