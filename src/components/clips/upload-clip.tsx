"use client"

/**
 * New clip: pick a video → check it (video, ≤ 100 MB, ≤ 90 s) → upload starts right away
 * (uploadMedia(file, "reel"), progress + cancel) while you write the caption → POST /reels with an
 * Idempotency-Key → the clip is "processing": poll GET /reels/{id} until ready / failed → open it.
 */
import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useSWRConfig } from "swr"
import {
  Check,
  Globe,
  Loader2,
  Lock,
  MapPin,
  Music,
  RotateCcw,
  Star,
  TriangleAlert,
  Upload,
  Users,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { api, errorMessage } from "@/lib/api"
import { useApi, useInvalidate } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { newClientId } from "@/lib/api/optimistic"
import { probeFile, uploadMedia } from "@/lib/api/upload"
import { fullNumber, kmDigits } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { useLiveEvents, useRealtime } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type { PlaceResponse, ReelResponse, Visibility } from "@/types/api"

import {
  clipFileProblem,
  defaultEdits,
  processingPollMs,
  reelTrimEnabled,
  trimFields,
  type ClipEdits,
} from "./clip-utils"

// The editor (frame strip, trim, cover) loads only once a video is picked
const ClipEditor = dynamic(() => import("./clip-editor"), {
  ssr: false,
  loading: () => <div className="shimmer aspect-[9/16] rounded-[22px] bg-ink-raised" />,
})

type Phase =
  | { name: "pick" }
  | { name: "details" }
  | { name: "posting" }
  | { name: "processing" | "ready" | "failed"; reelId: string }

const VISIBILITY: { id: Visibility; icon: typeof Globe; label: Copy }[] = [
  { id: "public", icon: Globe, label: { en: "Public", km: "សាធារណៈ" } },
  { id: "followers", icon: Users, label: { en: "Followers", km: "អ្នកតាមដាន" } },
  { id: "close_friends", icon: Star, label: { en: "Close friends", km: "មិត្តជិតស្និទ្ធ" } },
  { id: "private", icon: Lock, label: { en: "Only me", km: "តែខ្ញុំ" } },
]

const PROBLEM: Record<NonNullable<ReturnType<typeof clipFileProblem>>, Copy> = {
  not_video: { en: "Please choose a video file (MP4 or MOV).", km: "សូមជ្រើសឯកសារវីដេអូ (MP4 ឬ MOV)។" },
  too_big: { en: "This video is too big. The limit is 100 MB.", km: "វីដេអូនេះធំពេក។ ដែនកំណត់គឺ 100 MB។" },
  too_long: { en: "Clips can be up to 90 seconds long.", km: "ក្លីបអាចវែងបំផុត 90 វិនាទី។" },
}

const MAX_CAPTION = 2200

export function UploadClip() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const params = useSearchParams()
  const { mutate } = useSWRConfig()
  const invalidate = useInvalidate()

  const [phase, setPhase] = useState<Phase>({ name: "pick" })
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [durationMs, setDurationMs] = useState<number | undefined>()
  const [edits, setEdits] = useState<ClipEdits | null>(null)
  // Server-side trim / cover flag (read once on the client; the picker step doesn't render the editor)
  const [trimOn] = useState(reelTrimEnabled)
  const [pickError, setPickError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const [progress, setProgress] = useState(0)
  const [mediaId, setMediaId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<unknown>(null)
  const abort = useRef<AbortController | null>(null)
  const [idempotencyKey, setIdempotencyKey] = useState(newClientId)

  const [caption, setCaption] = useState("")
  const [visibility, setVisibility] = useState<Visibility>("public")
  const [commentsEnabled, setCommentsEnabled] = useState(true)
  const [place, setPlace] = useState<PlaceResponse | null>(null)
  const [soundId, setSoundId] = useState<string | null>(params.get("sound"))
  const sound = useApi(soundId ? ["sound", soundId] : null, () => api.sounds.get(soundId as string))

  const fileRef = useRef<HTMLInputElement>(null)

  // Free the local preview when it's replaced or the page closes
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl])
  useEffect(() => () => abort.current?.abort(), [])

  async function choose(f: File | undefined) {
    if (!f) return
    setPickError(null)
    const quick = clipFileProblem(f)
    if (quick) return setPickError(t(PROBLEM[quick]))
    const meta = await probeFile(f)
    const problem = clipFileProblem(f, meta.durationMs)
    if (problem) return setPickError(t(PROBLEM[problem]))

    abort.current?.abort()
    setFile(f)
    setDurationMs(meta.durationMs)
    setEdits(meta.durationMs ? defaultEdits(meta.durationMs) : null)
    setPreviewUrl(URL.createObjectURL(f))
    setIdempotencyKey(newClientId())
    setPhase({ name: "details" })
    void startUpload(f)
  }

  async function startUpload(f: File) {
    const ctrl = new AbortController()
    abort.current = ctrl
    setMediaId(null)
    setUploadError(null)
    setProgress(0)
    try {
      const up = await uploadMedia(f, "reel", { onProgress: setProgress, signal: ctrl.signal })
      if (!ctrl.signal.aborted) setMediaId(up.mediaId)
    } catch (e) {
      if (ctrl.signal.aborted || (e instanceof DOMException && e.name === "AbortError")) return
      setUploadError(e)
    }
  }

  function cancel() {
    abort.current?.abort()
    abort.current = null
    setFile(null)
    setPreviewUrl(null)
    setMediaId(null)
    setProgress(0)
    setUploadError(null)
    setPhase({ name: "pick" })
  }

  async function post() {
    if (!mediaId) return
    setPhase({ name: "posting" })
    try {
      const reel = await api.reels.create(
        {
          videoMediaId: mediaId,
          ...trimFields(edits, durationMs),
          caption: caption.trim() || undefined,
          visibility,
          commentsEnabled,
          ...(place ? { placeId: place.id } : {}),
          ...(soundId && sound.data ? { soundId } : {}),
        },
        idempotencyKey,
      )
      void mutate(keys.reel(reel.id), reel, { revalidate: false })
      setPhase({ name: reel.status, reelId: reel.id })
    } catch (e) {
      setPhase({ name: "details" })
      toast.error(t({ en: "Couldn’t post your clip", km: "មិនអាចបង្ហោះក្លីបរបស់អ្នកបានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  // Poll the new clip until processing finishes
  const reelId = "reelId" in phase ? phase.reelId : null
  const polling = phase.name === "processing"
  const attempt = useRef(0)
  const live = useLiveEvents()
  const reel = useApi<ReelResponse>(
    polling && reelId ? keys.reel(reelId) : null,
    () => api.reels.get(reelId as string),
    {
      // Live: the `media` event tells us when processing is done; otherwise poll (2 s → 6 s)
      refreshInterval: () => (live ? 0 : processingPollMs(attempt.current++)),
      dedupingInterval: 0,
    },
  )
  const { mutate: refreshReel } = reel
  useRealtime("media", (e) => {
    if (e.type === "reel_status" && polling && e.reelId === reelId) void refreshReel()
  })
  // After a reconnect we may have missed the event: check once
  useRealtime("reconnected", () => polling && void refreshReel())
  const status = reel.data?.status
  useEffect(() => {
    if (!polling || !reelId || !status || status === "processing") return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the server's processing result
    setPhase({ name: status, reelId })
    if (status === "ready") {
      invalidate("reels-feed", "user-reels")
      toast.success(t({ en: "Your clip is live 🎬", km: "ក្លីបរបស់អ្នកបានបង្ហោះហើយ 🎬" }))
    }
  }, [polling, reelId, status, invalidate, t])

  // Open the clip shortly after it's ready (separate effect so the phase change can't cancel it)
  const readyId = phase.name === "ready" ? phase.reelId : null
  useEffect(() => {
    if (!readyId) return
    const id = setTimeout(() => router.push(`/clips?id=${readyId}`), 900)
    return () => clearTimeout(id)
  }, [readyId, router])

  const uploading = !!file && !mediaId && !uploadError
  const pct = Math.round(progress * 100)

  if (phase.name === "processing" || phase.name === "ready" || phase.name === "failed") {
    return <ProcessingCard phase={phase.name} previewUrl={previewUrl} reelId={phase.reelId} onRetry={cancel} />
  }

  return (
    <div className="flex flex-col gap-5">
      <Steps step={phase.name === "pick" ? 0 : 1} />

      {phase.name === "pick" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void choose(e.dataTransfer.files?.[0])
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-4 rounded-[24px] border-2 border-dashed px-6 py-16 text-center transition-colors duration-micro",
            dragging ? "border-primary bg-brand-soft" : "border-line-default bg-subtle",
          )}
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-surface text-pink shadow-xs">
            <Upload className="size-7" aria-hidden="true" />
          </span>
          <div lang={locale}>
            <p className="text-title-l">{t({ en: "Select a vertical video", km: "ជ្រើសវីដេអូបញ្ឈរ" })}</p>
            <p className="mt-1 text-body-s text-muted-foreground">
              {t({
                en: "MP4 or MOV · up to 90 seconds · up to 100 MB · 9:16 looks best",
                km: "MP4 ឬ MOV · រហូតដល់ 90 វិនាទី · រហូតដល់ 100 MB · 9:16 ល្អបំផុត",
              })}
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/*"
            className="sr-only"
            aria-label={t({ en: "Choose a video", km: "ជ្រើសវីដេអូ" })}
            onChange={(e) => {
              void choose(e.target.files?.[0])
              e.target.value = ""
            }}
          />
          <Button className="press" onClick={() => fileRef.current?.click()}>
            {t({ en: "Choose video", km: "ជ្រើសវីដេអូ" })}
          </Button>
          {pickError && (
            <p role="alert" lang={locale} className="flex animate-fade-in items-center gap-2 text-body-s text-danger">
              <TriangleAlert className="size-4" aria-hidden="true" /> {pickError}
            </p>
          )}
        </div>
      ) : (
        <div className={cn("grid gap-6 sm:grid-cols-[226px_1fr]", trimOn && "md:grid-cols-[300px_1fr]")}>
          <div className="mx-auto w-[200px] sm:w-full">
            {previewUrl && durationMs && edits ? (
              <ClipEditor
                key={previewUrl}
                src={previewUrl}
                durationMs={durationMs}
                edits={edits}
                onChange={setEdits}
                trim={trimOn}
              >
                <div
                  className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.7))] p-3 text-white"
                  aria-live="polite"
                >
                  {uploadError ? (
                    <div className="flex flex-col gap-2">
                      <p lang={locale} className="text-label-m">
                        {t({ en: "Upload failed", km: "ការផ្ទុកឡើងបរាជ័យ" })}
                      </p>
                      <Button size="sm" variant="glass" onClick={() => file && void startUpload(file)}>
                        <RotateCcw /> {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
                      </Button>
                    </div>
                  ) : mediaId ? (
                    <p lang={locale} className="flex animate-fade-in items-center gap-1.5 text-label-m">
                      <Check className="size-4" aria-hidden="true" /> {t({ en: "Uploaded", km: "បានផ្ទុកឡើង" })}
                    </p>
                  ) : (
                    <>
                      <p lang={locale} className="mb-1.5 text-label-m tabular-nums">
                        {t({ en: `Uploading… ${pct}%`, km: `កំពុងផ្ទុកឡើង… ${pct}%` })}
                      </p>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-white/30">
                        <span
                          className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      </span>
                    </>
                  )}
                </div>
              </ClipEditor>
            ) : (
              <div className="relative aspect-[9/16] overflow-hidden rounded-[22px] bg-black">
                {previewUrl && (
                  <video
                    src={previewUrl}
                    muted
                    loop
                    autoPlay
                    playsInline
                    className="absolute inset-0 size-full object-cover"
                    aria-label={t({ en: "Clip preview", km: "មើលក្លីបជាមុន" })}
                  />
                )}
                <div
                  className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.7))] p-3 text-white"
                  aria-live="polite"
                >
                  {uploadError ? (
                    <div className="flex flex-col gap-2">
                      <p lang={locale} className="text-label-m">
                        {t({ en: "Upload failed", km: "ការផ្ទុកឡើងបរាជ័យ" })}
                      </p>
                      <Button size="sm" variant="glass" onClick={() => file && void startUpload(file)}>
                        <RotateCcw /> {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
                      </Button>
                    </div>
                  ) : mediaId ? (
                    <p lang={locale} className="flex animate-fade-in items-center gap-1.5 text-label-m">
                      <Check className="size-4" aria-hidden="true" /> {t({ en: "Uploaded", km: "បានផ្ទុកឡើង" })}
                    </p>
                  ) : (
                    <>
                      <p lang={locale} className="mb-1.5 text-label-m tabular-nums">
                        {t({ en: `Uploading… ${pct}%`, km: `កំពុងផ្ទុកឡើង… ${pct}%` })}
                      </p>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-white/30">
                        <span
                          className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
                          style={{ transform: `scaleX(${progress})` }}
                        />
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div>
              <label htmlFor="clip-caption" lang={locale} className="mb-1 block text-label-m text-muted-foreground">
                {t({ en: "Caption", km: "ចំណងជើង" })}
              </label>
              <textarea
                id="clip-caption"
                rows={3}
                dir="auto"
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, MAX_CAPTION))}
                placeholder={t({
                  en: "Say something about your clip… #hashtags @mentions",
                  km: "សរសេរអំពីក្លីបរបស់អ្នក… #ស្លាក @ឈ្មោះ",
                })}
                className="w-full resize-none rounded-[16px] border border-line-default bg-surface px-4 py-3 text-body-l outline-none focus-visible:shadow-focus"
              />
              <p className="text-right text-caption text-faint tabular-nums">
                {locale === "km" ? kmDigits(`${caption.length} / 2200`) : `${fullNumber(caption.length)} / 2,200`}
              </p>
            </div>

            <fieldset>
              <legend lang={locale} className="mb-2 text-label-m text-muted-foreground">
                {t({ en: "Who can watch", km: "អ្នកណាអាចមើល" })}
              </legend>
              <div className="flex flex-wrap gap-2" role="radiogroup">
                {VISIBILITY.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={visibility === v.id}
                    lang={locale}
                    onClick={() => setVisibility(v.id)}
                    className={cn(
                      "flex h-9 press items-center gap-1.5 rounded-full border px-3.5 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                      visibility === v.id
                        ? "border-primary/50 bg-brand-soft text-on-soft"
                        : "border-line-default hover:bg-subtle",
                    )}
                  >
                    <v.icon className="size-4" aria-hidden="true" /> {t(v.label)}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-2">
              <PlacePicker value={place} onChange={setPlace} />
              {soundId && (
                <span className="inline-flex h-9 max-w-full animate-scale-in items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-m">
                  <Music className="size-4 shrink-0 text-brand-text" aria-hidden="true" />
                  <span className="truncate">
                    {sound.data?.title ?? (sound.error ? t({ en: "Sound unavailable", km: "សំឡេងមិនមាន" }) : "…")}
                  </span>
                  <button
                    type="button"
                    aria-label={t({ en: "Remove sound", km: "ដកសំឡេងចេញ" })}
                    onClick={() => setSoundId(null)}
                    className="flex size-6 items-center justify-center rounded-full hover:bg-pressed"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              )}
            </div>
            {!soundId && (
              <p lang={locale} className="text-caption text-faint">
                {t({
                  en: "Your clip’s audio becomes its original sound. To use a sound, open it and tap “Use”.",
                  km: "សំឡេងក្លីបរបស់អ្នកក្លាយជាសំឡេងដើម។ ដើម្បីប្រើសំឡេងមួយ សូមបើកវា ហើយចុច “ប្រើ”។",
                })}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <label lang={locale} className="flex items-center gap-2.5 text-body-m text-muted-foreground">
          <Switch checked={commentsEnabled} onCheckedChange={setCommentsEnabled} />
          {t({ en: "Allow comments", km: "អនុញ្ញាតមតិ" })}
        </label>
        <div className="ml-auto flex gap-2">
          {phase.name === "pick" ? (
            <Button variant="outline" asChild>
              <Link href="/clips">{t({ en: "Cancel", km: "បោះបង់" })}</Link>
            </Button>
          ) : (
            <Button variant="outline" onClick={cancel} disabled={phase.name === "posting"}>
              {uploading ? t({ en: "Cancel upload", km: "បោះបង់ការផ្ទុក" }) : t({ en: "Change video", km: "ប្តូរវីដេអូ" })}
            </Button>
          )}
          <Button className="press" disabled={!mediaId || phase.name !== "details"} onClick={() => void post()}>
            {phase.name === "posting" ? (
              <>
                <Loader2 className="animate-spin" /> {t({ en: "Posting…", km: "កំពុងបង្ហោះ…" })}
              </>
            ) : uploading ? (
              t({ en: `Uploading ${pct}%`, km: `កំពុងផ្ទុក ${pct}%` })
            ) : (
              t({ en: "Post clip", km: "បង្ហោះក្លីប" })
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Steps({ step }: { step: number }) {
  const { t, locale } = useLocale()
  const labels: Copy[] = [
    { en: "Select", km: "ជ្រើស" },
    { en: "Details", km: "ព័ត៌មាន" },
    { en: "Post", km: "បង្ហោះ" },
  ]
  return (
    <ol className="flex items-center gap-3" aria-label={t({ en: "Progress", km: "វឌ្ឍនភាព" })}>
      {labels.map((s, i) => (
        <li
          key={s.en}
          className="flex flex-1 items-center gap-2 last:flex-none"
          aria-current={i === step ? "step" : undefined}
        >
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full text-label-s transition-colors duration-standard",
              i <= step ? "bg-primary text-white" : "bg-subtle text-muted-foreground",
            )}
          >
            {i < step ? <Check className="size-4 animate-pop" strokeWidth={3} /> : i + 1}
          </span>
          <span lang={locale} className={cn("text-label-m", i <= step ? "text-foreground" : "text-muted-foreground")}>
            {t(s)}
          </span>
          {i < labels.length - 1 && (
            <span className="h-0.5 flex-1 overflow-hidden rounded-full bg-subtle">
              <span
                className={cn(
                  "block h-full origin-left bg-primary transition-transform duration-large ease-enter",
                  i < step ? "scale-x-100" : "scale-x-0",
                )}
              />
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

/** After posting: processing → ready (opens the clip) or failed. */
function ProcessingCard({
  phase,
  previewUrl,
  reelId,
  onRetry,
}: {
  phase: "processing" | "ready" | "failed"
  previewUrl: string | null
  reelId: string
  onRetry: () => void
}) {
  const { t, locale } = useLocale()
  const rows: { id: string; label: Copy; state: "done" | "doing" | "todo" | "error" }[] = [
    { id: "up", label: { en: "Uploaded", km: "បានផ្ទុកឡើង" }, state: "done" },
    {
      id: "proc",
      label: { en: "Processing for every connection", km: "កំពុងរៀបចំសម្រាប់គ្រប់ការតភ្ជាប់" },
      state: phase === "processing" ? "doing" : phase === "failed" ? "error" : "done",
    },
    { id: "live", label: { en: "Live on Clips", km: "បង្ហាញលើក្លីប" }, state: phase === "ready" ? "done" : "todo" },
  ]
  return (
    <div className="grid animate-fade-in gap-6 sm:grid-cols-[226px_1fr]" aria-live="polite">
      <div className="relative mx-auto aspect-[9/16] w-[200px] overflow-hidden rounded-[22px] bg-black sm:w-full">
        {previewUrl && (
          <video
            src={previewUrl}
            muted
            loop
            autoPlay
            playsInline
            className="absolute inset-0 size-full object-cover opacity-70"
          />
        )}
        <span className="absolute inset-0 flex items-center justify-center">
          {phase === "processing" ? (
            <span
              className="size-14 animate-spin rounded-full border-4 border-white/30 border-t-white"
              aria-hidden="true"
            />
          ) : phase === "ready" ? (
            <span className="flex size-16 animate-pop items-center justify-center rounded-full bg-primary text-white">
              <Check className="size-8" strokeWidth={3} aria-hidden="true" />
            </span>
          ) : (
            <TriangleAlert className="size-12 text-sun" aria-hidden="true" />
          )}
        </span>
      </div>
      <div className="flex flex-col gap-5">
        <div lang={locale}>
          <h2 className="text-h3">
            {phase === "processing"
              ? t({ en: "Getting your clip ready…", km: "កំពុងរៀបចំក្លីបរបស់អ្នក…" })
              : phase === "ready"
                ? t({ en: "Your clip is live", km: "ក្លីបរបស់អ្នកបានបង្ហោះហើយ" })
                : t({ en: "We couldn’t process this video", km: "យើងមិនអាចរៀបចំវីដេអូនេះបានទេ" })}
          </h2>
          <p className="mt-1 text-body-m text-muted-foreground">
            {phase === "processing"
              ? t({
                  en: "You can leave this page — we’ll keep working on it.",
                  km: "អ្នកអាចចាកចេញពីទំព័រនេះ — យើងនឹងបន្តរៀបចំវា។",
                })
              : phase === "ready"
                ? t({ en: "Opening it now…", km: "កំពុងបើកវា…" })
                : t({
                    en: "Try a different file, or export it again as MP4 (H.264).",
                    km: "សាកល្បងឯកសារផ្សេង ឬនាំចេញម្តងទៀតជា MP4 (H.264)។",
                  })}
          </p>
        </div>
        <ol className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3" lang={locale}>
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full",
                  r.state === "done" && "bg-primary text-white",
                  r.state === "doing" && "bg-brand-soft text-brand-text",
                  r.state === "todo" && "bg-subtle text-faint",
                  r.state === "error" && "bg-danger-soft text-danger",
                )}
              >
                {r.state === "done" ? (
                  <Check className="size-4 animate-pop" strokeWidth={3} />
                ) : r.state === "doing" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : r.state === "error" ? (
                  <X className="size-4" />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
              <span className={cn("text-body-m", r.state === "todo" && "text-muted-foreground")}>{t(r.label)}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {phase === "failed" ? (
            <Button onClick={onRetry} className="press">
              <RotateCcw /> {t({ en: "Try another video", km: "សាកល្បងវីដេអូផ្សេង" })}
            </Button>
          ) : (
            <Button variant="outline" asChild>
              <Link href={`/clips?id=${reelId}`}>{t({ en: "Open clip", km: "បើកក្លីប" })}</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/** Optional place tag: popular places, or search GET /places?q= as you type. */
function PlacePicker({
  value,
  onChange,
}: {
  value: PlaceResponse | null
  onChange: (p: PlaceResponse | null) => void
}) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(id)
  }, [q])
  const popular = useApi(open && !debounced ? keys.popularPlaces : null, () => api.places.popular())
  const found = useApi(open && debounced ? ["places-search", debounced] : null, () => api.places.search(debounced))
  const places = useMemo(() => (debounced ? found.data : popular.data) ?? [], [debounced, found.data, popular.data])
  const name = (p: PlaceResponse) => (locale === "km" && p.nameKm ? p.nameKm : p.nameEn)

  if (value) {
    return (
      <span
        className="inline-flex h-9 max-w-full animate-scale-in items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-m"
        lang={locale}
      >
        <MapPin className="size-4 shrink-0 text-pink" aria-hidden="true" />
        <span className="truncate">{name(value)}</span>
        <button
          type="button"
          aria-label={t({ en: "Remove place", km: "ដកទីកន្លែងចេញ" })}
          onClick={() => onChange(null)}
          className="flex size-6 items-center justify-center rounded-full hover:bg-pressed"
        >
          <X className="size-3.5" />
        </button>
      </span>
    )
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 press" lang={locale}>
          <MapPin className="text-pink" /> {t({ en: "Add place", km: "បន្ថែមទីកន្លែង" })}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-2">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t({ en: "Search places", km: "ស្វែងរកទីកន្លែង" })}
          aria-label={t({ en: "Search places", km: "ស្វែងរកទីកន្លែង" })}
          className="mb-2 h-10 w-full rounded-full bg-subtle px-4 text-body-m outline-none focus-visible:shadow-focus"
        />
        <ul className="max-h-64 overflow-y-auto" role="listbox">
          {places.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                lang={locale}
                onClick={() => {
                  onChange(p)
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-body-m hover:bg-subtle"
              >
                <MapPin className="size-4 shrink-0 text-faint" aria-hidden="true" /> {name(p)}
              </button>
            </li>
          ))}
          {places.length === 0 && (found.isLoading || popular.isLoading) && (
            <li className="flex justify-center py-3">
              <Loader2 className="size-4 animate-spin text-faint" />
            </li>
          )}
          {places.length === 0 && !found.isLoading && !popular.isLoading && (
            <li lang={locale} className="px-3 py-2 text-body-s text-faint">
              {t({ en: "No places found", km: "រកមិនឃើញទីកន្លែង" })}
            </li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
