"use client"

/**
 * Create a post (dialog from the Composer, or /create). Every type: text (background + style),
 * photo, carousel (2–10 photos/videos), video, poll (2–4 options, duration, multi-choice, results
 * visibility) and audio. Files upload for real while the person keeps writing (uploadMedia: progress,
 * cancel, retry). Tag people, place, sound, audience and comments on/off. POST /posts carries an
 * Idempotency-Key that stays the same across retries of the same draft, so nothing posts twice.
 * The new post goes straight to the top of the home feed.
 */
import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  AudioLines,
  ChartColumn,
  Image as ImageIcon,
  ChevronDown,
  Loader2,
  SlidersHorizontal,
  Music,
  Plus,
  RotateCcw,
  Type,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { api, errorMessage } from "@/lib/api"
import { newClientId } from "@/lib/api/optimistic"
import { UPLOAD_LIMITS } from "@/lib/api/config"
import { kindOf, uploadMedia } from "@/lib/api/upload"
import { DEFAULT_EDITS, renderEdited, type PhotoEdits } from "@/lib/media-edit"
import { useMaybeMe } from "@/lib/auth/session"
import { duration } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { MediaKind, PlaceResponse, PostType, SoundResponse, UserSummaryResponse, Visibility } from "@/types/api"

import { PlacePicker, SoundPicker, TagPeoplePicker } from "./composer-pickers"
import {
  acceptFor,
  buildCreateRequest,
  draftProblem,
  keepForType,
  MAX_CAPTION,
  MAX_POLL_OPTION,
  MAX_POLL_OPTIONS,
  MEDIA_RULES,
  POLL_DURATIONS,
  type PollDuration,
} from "./create-post-utils"
import { useInsertNewPost } from "./feed-cache"
import { POSTER_MAX, TEXT_BACKGROUNDS, TEXT_STYLES, textBackground, textStyleClass } from "./post-utils"
import { VisibilityPicker } from "./visibility-picker"

const TYPES: { type: PostType; label: Copy; icon: typeof Type }[] = [
  { type: "text", label: { en: "Text", km: "អត្ថបទ" }, icon: Type },
  // "Photos" takes 1–10 photos/videos; it posts as photo, video or carousel depending on what was added
  { type: "carousel", label: { en: "Photos", km: "រូបថត" }, icon: ImageIcon },
  { type: "poll", label: { en: "Poll", km: "ស្ទង់មតិ" }, icon: ChartColumn },
  { type: "audio", label: { en: "Audio", km: "សំឡេង" }, icon: AudioLines },
]

const SIZE_LIMIT: Record<MediaKind, { bytes: number; message: Copy }> = {
  image: {
    bytes: UPLOAD_LIMITS.imageBytes,
    message: { en: "This photo is too big (max 10 MB)", km: "រូបថតនេះធំពេក (អតិបរមា 10 MB)" },
  },
  video: {
    bytes: UPLOAD_LIMITS.videoBytes,
    message: { en: "This video is too big (max 100 MB)", km: "វីដេអូនេះធំពេក (អតិបរមា 100 MB)" },
  },
  audio: {
    bytes: UPLOAD_LIMITS.audioBytes,
    message: { en: "This audio file is too big (max 20 MB)", km: "ឯកសារសំឡេងនេះធំពេក (អតិបរមា 20 MB)" },
  },
}

// The photo editor loads only when someone opens it
const PhotoEditor = dynamic(() => import("@/components/media-editor/photo-editor").then((m) => m.PhotoEditor), {
  ssr: false,
})

interface Upload {
  key: string
  /** The file that gets uploaded (for photos: the rendered copy) */
  file: File
  /** Photos: the untouched original, kept until the post is shared */
  original?: File
  edits?: PhotoEdits
  /** Edits the current `file` was rendered with (JSON), to skip re-rendering unchanged photos */
  renderedWith?: string
  preview: string
  kind: MediaKind
  progress: number
  /** editing = picked, waiting for the editor; rendering = baking the edits before upload */
  status: "editing" | "rendering" | "uploading" | "done" | "error"
  mediaId?: string
  durationMs?: number
  error?: string
  ctrl: AbortController
}

export function CreatePostForm({
  initialType = "photo",
  initialBackground,
  initialCaption,
  onDone,
  className,
}: {
  initialType?: PostType
  /** Start a text post on a background (composer "More → Background") */
  initialBackground?: string
  /** Prefilled caption, e.g. "#food " from Explore's "post the first #food" */
  initialCaption?: string
  onDone?: () => void
  className?: string
}) {
  const router = useRouter()
  const me = useMaybeMe()
  const { t, locale } = useLocale()
  const insertNewPost = useInsertNewPost()

  // "Photos" takes photos and videos (1–10), so photo / video / carousel all open it
  const [type, setType] = useState<PostType>(
    initialType === "photo" || initialType === "video" ? "carousel" : initialType,
  )
  const [moreOpen, setMoreOpen] = useState(!!initialBackground)
  const [visibility, setVisibility] = useState<Visibility>("public")
  const [caption, setCaption] = useState(initialCaption ?? "")
  // Plain text by default; a background is opt-in and only for short text
  const [bg, setBg] = useState<string>(initialBackground ?? "none")
  const [style, setStyle] = useState<string>(TEXT_STYLES[0].id)
  const [uploads, setUploads] = useState<Upload[]>([])
  const [options, setOptions] = useState(["", ""])
  const [pollDuration, setPollDuration] = useState<PollDuration>("1d")
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [showResults, setShowResults] = useState(true)
  const [commentsEnabled, setCommentsEnabled] = useState(true)
  const [tagged, setTagged] = useState<UserSummaryResponse[]>([])
  const [place, setPlace] = useState<PlaceResponse | null>(null)
  const [sound, setSound] = useState<SoundResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [tried, setTried] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const idempotencyKey = useRef(newClientId())
  const fileRef = useRef<HTMLInputElement>(null)
  const uploadsRef = useRef(uploads)
  useEffect(() => {
    uploadsRef.current = uploads
  }, [uploads])

  // Cancel uploads and free previews when the form goes away
  useEffect(
    () => () =>
      uploadsRef.current.forEach((u) => {
        if (u.status === "uploading") u.ctrl.abort()
        URL.revokeObjectURL(u.preview)
      }),
    [],
  )

  const rule = MEDIA_RULES[type]
  const ready = uploads.filter((u) => u.status === "done" && u.mediaId)
  const draft = {
    type,
    caption,
    visibility,
    commentsEnabled,
    media: ready.map((u) => ({ mediaId: u.mediaId!, kind: u.kind })),
    pendingUploads: uploads.filter((u) => u.status !== "done").length,
    pollOptions: options,
    pollDuration,
    pollAllowMultiple: allowMultiple,
    pollShowResults: showResults,
    textBackground: bg,
    textStyle: style,
    placeId: place?.id ?? null,
    soundId: sound?.id ?? null,
    taggedUserIds: tagged.map((u) => u.id),
    // Alt text from the photo editor, keyed by the uploaded media id (non-empty, trimmed, ≤ 300)
    altTexts: Object.fromEntries(
      ready
        .filter((u) => u.kind === "image" && u.edits?.altText.trim())
        .map((u) => [u.mediaId!, u.edits!.altText.trim().slice(0, 300)]),
    ),
  }
  const problem = draftProblem(draft)

  function patch(key: string, next: Partial<Upload>) {
    setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...next } : u)))
  }

  function discard(u: Upload) {
    if (u.status === "uploading") u.ctrl.abort()
    URL.revokeObjectURL(u.preview)
    setUploads((list) => list.filter((x) => x.key !== u.key))
  }

  function start(u: Upload) {
    uploadMedia(u.file, "post", { signal: u.ctrl.signal, onProgress: (f) => patch(u.key, { progress: f }) })
      .then((res) => patch(u.key, { status: "done", progress: 1, mediaId: res.mediaId, durationMs: res.durationMs }))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return
        patch(u.key, { status: "error", error: errorMessage(e, locale) })
      })
  }

  function retry(u: Upload) {
    const next = { ...u, status: "uploading" as const, progress: 0, error: undefined, ctrl: new AbortController() }
    setUploads((list) => list.map((x) => (x.key === u.key ? next : x)))
    start(next)
  }

  // ── Photo editor ────────────────────────────────────────────────
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorIndex, setEditorIndex] = useState(0)
  const editorSnapshot = useRef<Upload[]>([])
  const editorItems = uploads.map((u) => ({ id: u.key, file: u.original ?? u.file }))
  const editorEdits = Object.fromEntries(
    uploads.filter((u) => u.kind === "image").map((u) => [u.key, u.edits ?? DEFAULT_EDITS]),
  )

  function openEditor(at = 0) {
    editorSnapshot.current = uploads
    setEditorIndex(at)
    setEditorOpen(true)
  }

  /** Throw away uploads that are no longer in the list (cancel their upload, free their preview). */
  function release(list: Upload[]) {
    list.forEach((u) => {
      if (u.status === "uploading") u.ctrl.abort()
      URL.revokeObjectURL(u.preview)
    })
  }

  function cancelEditor() {
    setEditorOpen(false)
    // Photos picked but never confirmed go away; the rest returns to how it was before the editor opened
    const before = editorSnapshot.current
    const keep = new Set(before.map((u) => u.key))
    release(uploadsRef.current.filter((u) => !keep.has(u.key)))
    setUploads(before)
  }

  function onEditorItems(items: { id: string }[]) {
    setUploads((list) => items.map((it) => list.find((u) => u.key === it.id)).filter((u): u is Upload => !!u))
  }

  function onEditorEdits(next: Record<string, PhotoEdits>) {
    setUploads((list) => list.map((u) => (next[u.key] ? { ...u, edits: next[u.key] } : u)))
  }

  /** Bake each photo's edits (EXIF orientation, metadata/GPS stripped, ≤ 2048 px), then upload. */
  async function finishEditor() {
    setEditorOpen(false)
    const now = new Set(uploadsRef.current.map((u) => u.key))
    release(editorSnapshot.current.filter((u) => !now.has(u.key)))
    for (const u of uploadsRef.current) {
      if (u.kind !== "image" || !u.original) continue
      const edits = u.edits ?? DEFAULT_EDITS
      const sig = JSON.stringify(edits)
      if (u.renderedWith === sig && u.status !== "editing") continue
      if (u.status === "uploading") u.ctrl.abort()
      patch(u.key, { status: "rendering", progress: 0, mediaId: undefined, error: undefined })
      try {
        const file = await renderEdited(u.original, edits)
        const next: Upload = {
          ...u,
          file,
          preview: URL.createObjectURL(file),
          renderedWith: sig,
          status: "uploading",
          progress: 0,
          mediaId: undefined,
          ctrl: new AbortController(),
        }
        URL.revokeObjectURL(u.preview)
        setUploads((list) => list.map((x) => (x.key === u.key ? { ...next, edits: x.edits } : x)))
        start(next)
      } catch (e) {
        patch(u.key, { status: "error", error: errorMessage(e, locale) })
      }
    }
  }

  function addFiles(files: FileList | File[] | null) {
    if (!files) return
    const picked = Array.from(files)
    const rightType = picked.filter((f) => {
      const k = kindOf(f)
      return k && rule.kinds.includes(k)
    })
    if (rightType.length < picked.length) {
      toast.error(t({ en: "Some files don’t fit this post type", km: "ឯកសារខ្លះមិនត្រូវនឹងប្រភេទការបង្ហោះនេះទេ" }))
    }
    // Too-big files get their own message per file, before anything is uploaded
    const fits = rightType.filter((f) => {
      const k = kindOf(f)!
      if (f.size <= SIZE_LIMIT[k].bytes) return true
      toast.error(t(SIZE_LIMIT[k].message), { description: f.name })
      return false
    })
    // Single-item types replace what's there; carousels add up to 10
    const room = rule.max === 1 ? 1 : rule.max - uploads.length
    if (rule.max === 1) uploads.forEach(discard)
    if (fits.length > room && rule.max > 1) {
      toast(t({ en: `Up to ${rule.max} items per post`, km: `រហូតដល់ ${rule.max} ក្នុងមួយការបង្ហោះ` }))
    }
    const next: Upload[] = fits.slice(0, Math.max(0, room)).map((file) => {
      const kind = kindOf(file)!
      // Photos go through the editor first (and are rendered before upload); videos and audio upload now
      return {
        key: newClientId(),
        file,
        ...(kind === "image" ? { original: file, edits: DEFAULT_EDITS } : {}),
        preview: URL.createObjectURL(file),
        kind,
        progress: 0,
        status: kind === "image" ? "editing" : "uploading",
        ctrl: new AbortController(),
      } satisfies Upload
    })
    const all = rule.max === 1 ? next : [...uploads, ...next]
    setUploads((list) => (rule.max === 1 ? next : [...list, ...next]))
    next.filter((u) => u.status === "uploading").forEach(start)
    if (next.some((u) => u.kind === "image") && !editorOpen) {
      editorSnapshot.current = rule.max === 1 ? [] : uploads
      setEditorIndex(
        Math.max(
          0,
          all.findIndex((u) => u.key === next.find((x) => x.kind === "image")?.key),
        ),
      )
      setEditorOpen(true)
    }
  }

  function switchType(next: PostType) {
    if (next === type) return
    const { keep, drop } = keepForType(uploads, next)
    drop.forEach(discard)
    setUploads(keep)
    setType(next)
    setTried(false)
  }

  async function submit() {
    setTried(true)
    if (problem || submitting) return
    setSubmitting(true)
    try {
      const post = await api.posts.create(buildCreateRequest(draft), idempotencyKey.current)
      insertNewPost(post)
      idempotencyKey.current = newClientId()
      toast.success(t({ en: "Your post is live", km: "ការបង្ហោះរបស់អ្នកបានចេញហើយ" }))
      uploads.forEach((u) => URL.revokeObjectURL(u.preview))
      setUploads([])
      if (onDone) onDone()
      else router.push("/home")
    } catch (e) {
      toast.error(t({ en: "Couldn’t share your post", km: "មិនអាចចែករំលែកការបង្ហោះបានទេ" }), {
        description: errorMessage(e, locale),
      })
    } finally {
      setSubmitting(false)
    }
  }

  const captionLabel =
    type === "poll"
      ? t({ en: "Your question", km: "សំណួររបស់អ្នក" })
      : type === "text"
        ? t({ en: "What’s on your mind?", km: "តើអ្នកកំពុងគិតអ្វី?" })
        : t({ en: "Write a caption…", km: "សរសេរចំណងជើង…" })

  const posterMode = bg !== "none" && caption.trim().length <= POSTER_MAX
  const poster = type === "text" && posterMode
  // One textarea for every type, so switching a text post between plain and poster keeps the caret
  const captionBlock = (
    <div
      className={cn(
        poster && "flex min-h-[220px] items-center justify-center rounded-lg px-6 py-8",
        poster && textBackground(bg).className,
      )}
    >
      <textarea
        value={caption}
        maxLength={MAX_CAPTION}
        rows={type === "poll" ? 2 : 3}
        onChange={(e) => setCaption(e.target.value)}
        aria-label={captionLabel}
        placeholder={captionLabel}
        autoFocus={type === "text"}
        lang={/[\u1780-\u17FF]/.test(caption) ? "km" : undefined}
        className={cn(
          "field-sizing-content w-full resize-none outline-none",
          poster
            ? cn(
                "max-h-80 max-w-[540px] bg-transparent text-center text-[22px]/[30px] text-white caret-white drop-shadow-sm placeholder:text-white/70",
                textStyleClass(style),
              )
            : "min-h-20 rounded-[18px] border border-line bg-surface px-4 py-3 text-body-l placeholder:text-faint focus:border-primary focus:shadow-focus",
        )}
      />
    </div>
  )

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {editorOpen && (
        <PhotoEditor
          open={editorOpen}
          items={editorItems}
          edits={editorEdits}
          onEditsChange={onEditorEdits}
          onItemsChange={type === "carousel" ? onEditorItems : undefined}
          onAddFiles={type === "carousel" && uploads.length < rule.max ? () => fileRef.current?.click() : undefined}
          initialIndex={editorIndex}
          onDone={() => void finishEditor()}
          onCancel={cancelEditor}
        />
      )}
      {/* Author + audience */}
      <div className="flex items-center gap-3">
        <UserAvatar src={me?.avatarUrl} name={me?.displayName} alt="" size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-title-s">{me?.displayName}</p>
          <p className="truncate text-caption text-faint">@{me?.username}</p>
        </div>
        <VisibilityPicker value={visibility} onChange={setVisibility} />
      </div>

      {/* Type switcher with a sliding indicator (transform only) */}
      <div className="-mx-1 scrollbar-none overflow-x-auto px-1">
        <SegmentedTabs<PostType>
          variant="pill"
          stretch
          ariaLabel={t({ en: "Post type", km: "ប្រភេទការបង្ហោះ" })}
          value={type}
          onChange={switchType}
          items={TYPES.map((x) => ({
            id: x.type,
            lang: locale,
            label: (
              <span
                title={t(x.label)}
                className="flex min-w-0 flex-col items-center justify-center gap-0.5 sm:flex-row sm:gap-1.5"
              >
                <x.icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate text-[11px] sm:text-label-m">{t(x.label)}</span>
              </span>
            ),
          }))}
        />
      </div>

      {rule.max === 0 && captionBlock}

      {/* Uploads */}
      {rule.max > 0 && (
        <div className="flex animate-fade-in flex-col gap-3">
          {uploads.length > 0 && (
            <ul
              className={cn(
                "grid gap-2",
                type === "carousel" && uploads.length > 1 ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-1",
              )}
            >
              {uploads.map((u, i) => (
                <UploadTile
                  key={u.key}
                  upload={u}
                  index={i}
                  wide={type !== "carousel" || uploads.length === 1}
                  onRemove={discard}
                  onRetry={retry}
                  onEdit={() => openEditor(i)}
                />
              ))}
              {type === "carousel" && uploads.length < rule.max && (
                <li>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex aspect-square w-full press flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-dashed border-line-default text-label-s text-muted-foreground outline-none hover:bg-subtle focus-visible:shadow-focus"
                  >
                    <Plus className="size-5" />
                    {uploads.length}/{rule.max}
                  </button>
                </li>
              )}
            </ul>
          )}
          {uploads.length === 0 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                addFiles(e.dataTransfer.files)
              }}
              className={cn(
                "flex min-h-40 flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed px-6 py-8 text-center transition-colors duration-micro outline-none focus-visible:shadow-focus",
                dragOver ? "border-primary bg-brand-soft/50" : "border-line-default hover:bg-subtle",
              )}
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand-text">
                <Upload className="size-5" />
              </span>
              <span lang={locale} className="text-title-s">
                {type === "carousel"
                  ? t({ en: "Add up to 10 photos or videos", km: "បន្ថែមរូបថត ឬវីដេអូរហូតដល់ ១០" })
                  : type === "video"
                    ? t({ en: "Add a video", km: "បន្ថែមវីដេអូ" })
                    : type === "audio"
                      ? t({ en: "Add an audio file", km: "បន្ថែមឯកសារសំឡេង" })
                      : t({ en: "Add a photo", km: "បន្ថែមរូបថត" })}
              </span>
              <span lang={locale} className="text-body-s text-muted-foreground">
                {type === "video"
                  ? t({ en: "Drag it here or browse · up to 100 MB", km: "អូសមកទីនេះ ឬរកមើល · រហូតដល់ 100 MB" })
                  : type === "audio"
                    ? t({ en: "MP3, M4A or WAV · up to 20 MB", km: "MP3, M4A ឬ WAV · រហូតដល់ 20 MB" })
                    : t({ en: "Drag here or browse · up to 10 MB each", km: "អូសមកទីនេះ ឬរកមើល · រហូតដល់ 10 MB" })}
              </span>
            </button>
          )}
          {rule.max === 1 && uploads.length > 0 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              lang={locale}
              className="w-fit text-label-m text-brand-text hover:underline"
            >
              {t({ en: "Replace file", km: "ប្តូរឯកសារ" })}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            hidden
            accept={acceptFor(type)}
            multiple={type === "carousel"}
            onChange={(e) => {
              addFiles(e.target.files)
              e.target.value = ""
            }}
          />
        </div>
      )}

      {rule.max > 0 && captionBlock}

      {/* Poll */}
      {type === "poll" && (
        <div className="flex animate-fade-in flex-col gap-2">
          {options.map((o, i) => (
            <div key={i} className="flex animate-enter items-center gap-2">
              <input
                value={o}
                maxLength={MAX_POLL_OPTION}
                onChange={(e) => setOptions((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder={t({ en: `Option ${i + 1}`, km: `ជម្រើស ${i + 1}` })}
                lang={/[ក-៿]/.test(o) ? "km" : undefined}
                className="h-11 min-w-0 flex-1 rounded-[12px] border-[1.5px] border-line-default bg-surface px-3.5 text-body-m outline-none placeholder:text-faint focus:border-primary focus:shadow-focus"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOptions((list) => list.filter((_, j) => j !== i))}
                  aria-label={t({ en: "Remove option", km: "ដកជម្រើសចេញ" })}
                  className="flex size-9 press items-center justify-center rounded-full text-muted-foreground hover:bg-subtle"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          ))}
          {options.length < MAX_POLL_OPTIONS && (
            <button
              type="button"
              onClick={() => setOptions((list) => [...list, ""])}
              lang={locale}
              className="flex h-10 w-fit press items-center gap-1.5 rounded-full px-3 text-label-m text-brand-text hover:bg-brand-soft"
            >
              <Plus className="size-4" /> {t({ en: "Add option", km: "បន្ថែមជម្រើស" })}
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span lang={locale} className="text-label-m text-muted-foreground">
              {t({ en: "Ends in", km: "បញ្ចប់ក្នុង" })}
            </span>
            {POLL_DURATIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={pollDuration === d.id}
                onClick={() => setPollDuration(d.id)}
                lang={locale}
                className={cn(
                  "h-8 press rounded-full border px-3 text-label-m outline-none focus-visible:shadow-focus",
                  pollDuration === d.id
                    ? "border-primary bg-brand-soft text-on-soft"
                    : "border-line-default text-muted-foreground",
                )}
              >
                {t(d.label)}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between gap-3 pt-1">
            <span lang={locale} className="text-label-m">
              {t({ en: "Allow picking more than one", km: "អនុញ្ញាតឱ្យជ្រើសច្រើន" })}
            </span>
            <Switch checked={allowMultiple} onCheckedChange={setAllowMultiple} />
          </label>
          <label className="flex items-center justify-between gap-3">
            <span lang={locale} className="text-label-m">
              {t({ en: "Show results before voting", km: "បង្ហាញលទ្ធផលមុនបោះឆ្នោត" })}
            </span>
            <Switch checked={showResults} onCheckedChange={setShowResults} />
          </label>
        </div>
      )}

      {/* Extras */}
      <div className="flex flex-wrap gap-2">
        <TagPeoplePicker value={tagged} onChange={setTagged} />
        <PlacePicker value={place} onChange={setPlace} />
        {type !== "audio" && <SoundPicker value={sound} onChange={setSound} />}
      </div>
      {tagged.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tagged.map((u) => (
            <li key={u.id} className="flex animate-scale-in items-center gap-1 rounded-full bg-subtle py-1 pr-1 pl-1">
              <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={22} />
              <span className="text-label-s">@{u.username}</span>
              <button
                type="button"
                onClick={() => setTagged((list) => list.filter((x) => x.id !== u.id))}
                aria-label={t({ en: `Remove ${u.displayName}`, km: `ដក ${u.displayName}` })}
                className="rounded-full p-0.5 hover:bg-pressed"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {sound && type !== "audio" && (
        <p className="flex animate-fade-in items-center gap-1.5 text-label-s text-muted-foreground">
          <Music className="size-3.5 text-brand-text" /> {sound.title}
          {sound.artistName ? ` · ${sound.artistName}` : ""}
        </p>
      )}

      {/* More options */}
      <div className="border-t border-line pt-3">
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((o) => !o)}
          lang={locale}
          className="flex h-9 w-full items-center justify-between rounded-full px-1 text-label-m text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
        >
          {t({ en: "More options", km: "ជម្រើសបន្ថែម" })}
          <ChevronDown
            className={cn("size-4 transition-transform duration-standard ease-enter", moreOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
        {/* stays mounted (keeps its fields); shown with a fade-in, no height animation */}
        <div hidden={!moreOpen} className="animate-enter">
          <div className="flex flex-col gap-4">
            {type === "text" && (
              <div className="flex flex-col gap-2 pt-2">
                <span lang={locale} className="text-label-m">
                  {t({ en: "Background", km: "ផ្ទៃខាងក្រោយ" })}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={bg === "none"}
                    onClick={() => setBg("none")}
                    lang={locale}
                    className={cn(
                      "h-8 press rounded-full border px-3 text-label-m outline-none focus-visible:shadow-focus",
                      bg === "none"
                        ? "border-primary bg-brand-soft text-on-soft"
                        : "border-line-default text-muted-foreground",
                    )}
                  >
                    {t({ en: "None", km: "គ្មាន" })}
                  </button>
                  {TEXT_BACKGROUNDS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      aria-label={b.label}
                      aria-pressed={bg === b.id}
                      onClick={() => setBg(b.id)}
                      className={cn(
                        "size-8 press rounded-full outline-none focus-visible:shadow-focus",
                        b.className,
                        bg === b.id && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
                      )}
                    />
                  ))}
                </div>
                {bg !== "none" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {TEXT_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={style === st.id}
                        onClick={() => setStyle(st.id)}
                        lang={locale}
                        className={cn(
                          "h-8 press rounded-full border px-3 text-label-m outline-none focus-visible:shadow-focus",
                          style === st.id
                            ? "border-primary bg-brand-soft text-on-soft"
                            : "border-line-default text-muted-foreground",
                        )}
                      >
                        {t(st.label)}
                      </button>
                    ))}
                  </div>
                )}
                {bg !== "none" && !posterMode && (
                  <p lang={locale} className="text-caption text-faint">
                    {t({
                      en: `Backgrounds are for short text (up to ${POSTER_MAX} characters). Longer posts show as plain text.`,
                      km: `ផ្ទៃខាងក្រោយសម្រាប់អត្ថបទខ្លី (រហូតដល់ ${POSTER_MAX} តួអក្សរ)។`,
                    })}
                  </p>
                )}
              </div>
            )}
            <label className="flex items-center justify-between gap-3 pt-2 pb-1">
              <span lang={locale} className="text-label-m">
                {t({ en: "Allow comments", km: "អនុញ្ញាតមតិ" })}
              </span>
              <Switch checked={commentsEnabled} onCheckedChange={setCommentsEnabled} />
            </label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p
          lang={locale}
          role={tried && problem ? "alert" : undefined}
          className={cn("min-w-0 text-body-s", tried && problem ? "animate-fade-in text-danger" : "text-faint")}
        >
          {tried && problem ? t(problem) : `${caption.length}/${MAX_CAPTION}`}
        </p>
        <Button onClick={submit} disabled={submitting || !!problem} className="min-w-28 press">
          {submitting || draft.pendingUploads > 0 ? <Loader2 className="animate-spin" /> : null}
          {draft.pendingUploads > 0 ? t({ en: "Uploading…", km: "កំពុងផ្ទុកឡើង…" }) : t({ en: "Post", km: "បង្ហោះ" })}
        </Button>
      </div>
    </div>
  )
}

function UploadTile({
  upload: u,
  index,
  wide,
  onRemove,
  onRetry,
  onEdit,
}: {
  upload: Upload
  index: number
  wide: boolean
  onRemove: (u: Upload) => void
  onRetry: (u: Upload) => void
  onEdit: () => void
}) {
  const { t, locale } = useLocale()
  const pct = Math.round(u.progress * 100)
  return (
    <li
      style={{ "--i": index } as React.CSSProperties}
      className={cn(
        "relative animate-scale-in overflow-hidden rounded-[16px] bg-subtle stagger",
        u.kind === "audio" ? "h-20" : wide ? "aspect-video" : "aspect-square",
      )}
    >
      {u.kind === "image" && <Image src={u.preview} alt="" fill unoptimized sizes="320px" className="object-cover" />}
      {u.kind === "video" && (
        <video src={u.preview} muted playsInline preload="metadata" className="size-full object-cover" />
      )}
      {u.kind === "audio" && (
        <div className="flex size-full items-center gap-3 px-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand-text">
            <AudioLines className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-s">{u.file.name}</span>
            <span className="block text-caption text-faint">{u.durationMs ? duration(u.durationMs) : ""}</span>
          </span>
        </div>
      )}

      {(u.status === "rendering" || u.status === "editing") && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/55 px-3 py-2 text-label-s text-white backdrop-blur-sm">
          <Loader2 className="size-3.5 animate-spin" />
          <span lang={locale}>
            {u.status === "rendering"
              ? t({ en: "Preparing…", km: "កំពុងរៀបចំ…" })
              : t({ en: "Waiting for edits", km: "រង់ចាំការកែ" })}
          </span>
        </div>
      )}
      {u.kind === "image" && u.status !== "rendering" && (
        <button
          type="button"
          onClick={onEdit}
          className="absolute top-2 left-2 flex h-7 press items-center gap-1 rounded-full bg-black/60 px-2.5 text-label-s text-white outline-none focus-visible:shadow-focus"
        >
          <SlidersHorizontal className="size-3.5" /> <span lang={locale}>{t({ en: "Edit", km: "កែ" })}</span>
        </button>
      )}
      {u.status === "uploading" && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/55 px-3 py-2 text-label-s text-white backdrop-blur-sm">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
            <span
              className="block h-full origin-left rounded-full bg-white transition-transform duration-standard ease-enter"
              style={{ transform: `scaleX(${u.progress})` }}
            />
          </span>
          <span className="tabular-nums">{pct}%</span>
        </div>
      )}
      {u.status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/60 p-2 text-center text-white">
          <AlertCircle className="size-5" />
          <span lang={locale} className="line-clamp-2 text-label-s">
            {u.error}
          </span>
          <button
            type="button"
            onClick={() => onRetry(u)}
            className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-label-s hover:bg-white/30"
          >
            <RotateCcw className="size-3" /> {t({ en: "Retry", km: "ព្យាយាមម្តងទៀត" })}
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => onRemove(u)}
        aria-label={
          u.status === "uploading" ? t({ en: "Cancel upload", km: "បោះបង់ការផ្ទុកឡើង" }) : t({ en: "Remove", km: "ដកចេញ" })
        }
        className="absolute top-2 right-2 flex size-7 press items-center justify-center rounded-full bg-black/60 text-white outline-none focus-visible:shadow-focus"
      >
        <X className="size-4" />
      </button>
    </li>
  )
}
