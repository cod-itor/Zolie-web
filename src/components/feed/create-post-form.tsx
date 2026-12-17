"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AudioLines,
  ChartColumn,
  ChevronDown,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  MapPin,
  Mic,
  Music,
  Pencil,
  Plus,
  Smile,
  Star,
  Trash2,
  Type,
  Upload,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { createPost } from "@/lib/api/mutations"
import { me } from "@/mocks/users"
import type { Audience, PostType } from "@/types/api"

const TYPES: { type: PostType; label: string; icon: typeof Type }[] = [
  { type: "TEXT", label: "Text", icon: Type },
  { type: "PHOTO", label: "Photo", icon: ImageIcon },
  { type: "CAROUSEL", label: "Carousel", icon: LayoutGrid },
  { type: "VIDEO", label: "Video", icon: Video },
  { type: "POLL", label: "Poll", icon: ChartColumn },
  { type: "AUDIO", label: "Audio", icon: AudioLines },
]

const AUDIENCES: { value: Audience; label: string; icon: typeof Globe }[] = [
  { value: "PUBLIC", label: "Public", icon: Globe },
  { value: "FOLLOWERS", label: "Followers", icon: Users },
  { value: "CLOSE_FRIENDS", label: "Close friends", icon: Star },
  { value: "ONLY_ME", label: "Only me", icon: Lock },
]

const BACKGROUNDS = [
  { id: "SUNRISE", className: "bg-sunrise", label: "Sunrise" },
  { id: "MEKONG", className: "bg-[linear-gradient(135deg,#0ea5a4,#3b82f6_55%,#7b2ff2)]", label: "Mekong" },
  { id: "LOTUS", className: "bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)]", label: "Lotus" },
] as const

const MAX_CAPTION = 2200

type Media = { url: string; name: string }

export function CreatePostForm({
  initialType = "PHOTO",
  onDone,
  className,
}: {
  initialType?: PostType
  onDone?: () => void
  className?: string
}) {
  const router = useRouter()
  const ids = useId()
  const [type, setType] = useState<PostType>(initialType)
  const [audience, setAudience] = useState<Audience>("PUBLIC")
  const [caption, setCaption] = useState("")
  const [bg, setBg] = useState<(typeof BACKGROUNDS)[number]["id"]>("SUNRISE")
  const [media, setMedia] = useState<Media[]>([])
  const [question, setQuestion] = useState("")
  const [options, setOptions] = useState(["", "", ""])
  const [pollDays, setPollDays] = useState("2")
  const [allowComments, setAllowComments] = useState(true)
  const [tags, setTags] = useState<string[]>([])
  const [videoProgress, setVideoProgress] = useState<number | null>(null)
  const [recording, setRecording] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Revoke preview URLs when they're no longer used
  useEffect(() => () => media.forEach((m) => URL.revokeObjectURL(m.url)), [media])

  useEffect(() => {
    if (videoProgress === null || videoProgress >= 100) return
    const t = setTimeout(() => setVideoProgress((p) => Math.min(100, (p ?? 0) + 12)), 300)
    return () => clearTimeout(t)
  }, [videoProgress])

  const aud = AUDIENCES.find((a) => a.value === audience)!
  const filledOptions = options.filter((o) => o.trim())
  const valid =
    (type === "TEXT" && caption.trim().length > 0) ||
    ((type === "PHOTO" || type === "CAROUSEL") && media.length > 0) ||
    (type === "VIDEO" && videoProgress === 100) ||
    (type === "POLL" && question.trim() && filledOptions.length >= 2) ||
    (type === "AUDIO" && (recording || media.length > 0))

  function pickFiles(files: FileList | null) {
    if (!files?.length) return
    const next = Array.from(files)
      .slice(0, type === "CAROUSEL" ? 10 - media.length : 1)
      .map((f) => ({ url: URL.createObjectURL(f), name: f.name }))
    setMedia((m) => (type === "CAROUSEL" ? [...m, ...next] : next))
    if (type === "VIDEO") setVideoProgress(8)
  }

  async function submit() {
    if (!valid) return
    setSubmitting(true)
    await createPost({ type, audience, caption, question, options: filledOptions, allowComments })
    setSubmitting(false)
    toast.success("Your post is live", { description: "Shared with " + aud.label.toLowerCase() + "." })
    onDone?.()
    router.push("/home")
  }

  const accept = type === "VIDEO" ? "video/*" : type === "AUDIO" ? "audio/*" : "image/*"

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Type switcher */}
      <div role="tablist" aria-label="Post type" className="-mx-1 scrollbar-none flex overflow-x-auto px-1">
        <div className="flex gap-1 rounded-full bg-subtle p-1">
          {TYPES.map((t) => (
            <button
              key={t.type}
              type="button"
              role="tab"
              aria-selected={type === t.type}
              onClick={() => {
                setType(t.type)
                setMedia([])
                setVideoProgress(null)
              }}
              className={cn(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-label-m transition-colors outline-none focus-visible:shadow-focus",
                type === t.type
                  ? "bg-surface text-foreground shadow-xs [&_svg]:text-brand-text"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Author + audience */}
      <div className="flex items-center gap-3">
        <UserAvatar src={me.avatarUrl} alt="" size={40} />
        <div>
          <p className="text-title-s">{me.displayName}</p>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="mt-0.5 inline-flex h-7 items-center gap-1 rounded-full bg-brand-soft px-2.5 text-label-s text-on-soft outline-none focus-visible:shadow-focus"
                aria-label={`Audience: ${aud.label}`}
              >
                <aud.icon className="size-3.5" /> {aud.label} <ChevronDown className="size-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup value={audience} onValueChange={(v) => setAudience(v as Audience)}>
                {AUDIENCES.map((a) => (
                  <DropdownMenuRadioItem key={a.value} value={a.value}>
                    <a.icon /> {a.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Body per type */}
      {type === "POLL" ? (
        <div className="flex flex-col gap-3">
          <label htmlFor={`${ids}-q`} className="text-label-m">
            Question
          </label>
          <input
            id={`${ids}-q`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask something…"
            maxLength={140}
            className="h-12 rounded-md border border-line bg-subtle px-4 text-body-l outline-none placeholder:text-faint focus-visible:border-ring focus-visible:shadow-focus"
          />
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <label className="sr-only" htmlFor={`${ids}-o${i}`}>
                Option {i + 1}
              </label>
              <input
                id={`${ids}-o${i}`}
                value={o}
                onChange={(e) => setOptions((opts) => opts.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder={i < 2 ? `Option ${i + 1}` : `Option ${i + 1} (optional)`}
                maxLength={40}
                className="h-12 min-w-0 flex-1 rounded-md border border-line bg-subtle px-4 text-body-l outline-none placeholder:text-faint focus-visible:border-ring focus-visible:bg-surface focus-visible:shadow-focus"
              />
              {i >= 2 && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove option ${i + 1}`}
                  onClick={() => setOptions((opts) => opts.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              )}
            </div>
          ))}
          {options.length < 4 && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start text-brand-text"
              onClick={() => setOptions((o) => [...o, ""])}
            >
              <Plus /> Add option
            </Button>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span id={`${ids}-ends`} className="text-body-m">
              Poll ends in
            </span>
            <Select value={pollDays} onValueChange={setPollDays}>
              <SelectTrigger
                aria-labelledby={`${ids}-ends`}
                className="h-10 w-auto rounded-full border-0 bg-subtle px-4 text-label-m"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["1", "2", "3", "7"].map((d) => (
                  <SelectItem key={d} value={d}>
                    {d} {d === "1" ? "day" : "days"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <SwitchRow label="Allow multiple answers" />
          <SwitchRow label="Show results before voting" />
        </div>
      ) : (
        <>
          {type === "TEXT" ? (
            <div
              className={cn(
                "relative flex min-h-[240px] items-center justify-center rounded-lg p-6",
                BACKGROUNDS.find((b) => b.id === bg)!.className,
              )}
            >
              <label htmlFor={`${ids}-text`} className="sr-only">
                What’s on your mind?
              </label>
              <textarea
                id={`${ids}-text`}
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, 280))}
                placeholder="What’s on your mind?"
                rows={3}
                className="w-full resize-none bg-transparent text-center text-h2 text-white outline-none placeholder:text-white/70"
              />
              <div className="absolute bottom-3 left-3 flex gap-2" role="radiogroup" aria-label="Background">
                {BACKGROUNDS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    role="radio"
                    aria-checked={bg === b.id}
                    aria-label={b.label}
                    onClick={() => setBg(b.id)}
                    className={cn(
                      "size-7 rounded-full border-2 border-white/70 outline-none focus-visible:shadow-focus",
                      b.className,
                      bg === b.id && "ring-2 ring-white",
                    )}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor={`${ids}-cap`} className="sr-only">
                Caption
              </label>
              <textarea
                id={`${ids}-cap`}
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, MAX_CAPTION))}
                placeholder={
                  type === "AUDIO"
                    ? "Say something about your recording…"
                    : "Write a caption… use @ to tag and # for hashtags"
                }
                rows={2}
                className="w-full resize-none bg-transparent text-body-l outline-none placeholder:text-faint"
              />
              <p className="text-right text-caption text-faint tabular-nums">
                {caption.length} / {MAX_CAPTION.toLocaleString("en-US")}
              </p>
            </div>
          )}

          {(type === "PHOTO" || type === "CAROUSEL" || type === "VIDEO") && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept={accept}
                multiple={type === "CAROUSEL"}
                className="sr-only"
                onChange={(e) => pickFiles(e.target.files)}
                aria-label="Choose files"
              />
              {media.length === 0 ? (
                <Dropzone type={type} onBrowse={() => fileRef.current?.click()} onDrop={pickFiles} />
              ) : type === "VIDEO" ? (
                <div className="flex flex-col gap-3 rounded-lg border border-line bg-subtle p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-12 items-center justify-center rounded-md bg-pink-soft text-pink">
                      <Video className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-title-s">{media[0].name}</p>
                      <p className="text-caption text-faint">
                        {videoProgress! < 100
                          ? `Processing… ${videoProgress}%`
                          : "Ready to post · we’ll compress it for slow connections"}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Remove video"
                      onClick={() => (setMedia([]), setVideoProgress(null))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Progress value={videoProgress ?? 0} aria-label="Upload progress" />
                </div>
              ) : type === "PHOTO" ? (
                <div className="relative aspect-[544/330] overflow-hidden rounded-lg bg-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img src={media[0].url} alt="Selected photo preview" className="size-full object-cover" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <Button variant="glass" size="icon-sm" aria-label="Edit photo" className="bg-black/40">
                      <Pencil />
                    </Button>
                    <Button
                      variant="glass"
                      size="icon-sm"
                      aria-label="Remove photo"
                      className="bg-black/40"
                      onClick={() => setMedia([])}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Button
                    variant="glass"
                    size="sm"
                    className="absolute right-3 bottom-3 bg-black/45"
                    onClick={() => {
                      setType("CAROUSEL")
                      fileRef.current?.click()
                    }}
                  >
                    <Plus /> Add more
                  </Button>
                </div>
              ) : (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {media.map((m, i) => (
                    <li key={m.url} className="relative aspect-square overflow-hidden rounded-md bg-subtle">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                      <img src={m.url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-black/55 px-1.5 text-label-s text-white">
                        {i + 1}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove photo ${i + 1}`}
                        onClick={() => setMedia((all) => all.filter((x) => x.url !== m.url))}
                        className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                  {media.length < 10 && (
                    <li>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line-default text-label-s text-muted-foreground hover:border-primary hover:text-brand-text"
                      >
                        <Plus className="size-5" /> Add
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </>
          )}

          {type === "AUDIO" && (
            <div className="flex items-center gap-4 rounded-lg bg-subtle p-4">
              <button
                type="button"
                onClick={() => setRecording((r) => !r)}
                aria-pressed={recording}
                className={cn(
                  "flex size-14 shrink-0 items-center justify-center rounded-full text-white outline-none focus-visible:shadow-focus",
                  recording ? "animate-pulse bg-pink" : "bg-primary shadow-brand",
                )}
                aria-label={recording ? "Stop recording" : "Start recording"}
              >
                <Mic className="size-6" />
              </button>
              <div className="flex-1">
                <p className="text-title-s">{recording ? "Recording… tap to stop" : "Record up to 3 minutes"}</p>
                <p className="text-caption text-faint">Voice, music or a quick story — or upload an audio file.</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload /> Upload
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => pickFiles(e.target.files)}
                aria-label="Upload audio"
              />
            </div>
          )}

          {/* Add to your post */}
          <div className="flex flex-col gap-3 rounded-[18px] border border-line p-4">
            <div className="flex items-center justify-between">
              <span className="text-body-m text-muted-foreground">Add to your post</span>
              <div className="flex gap-1">
                {[
                  { label: "Tag people", icon: UserPlus, tone: "text-mekong", tag: "with Dara Pich" },
                  { label: "Add location", icon: MapPin, tone: "text-pink", tag: "Angkor Wat, Siem Reap" },
                  { label: "Add sound", icon: Music, tone: "text-brand-text", tag: "Chapei at dusk · Bopha Ly" },
                  { label: "Feeling", icon: Smile, tone: "text-sun", tag: "feeling grateful 🙏" },
                ].map((a) => (
                  <Button
                    key={a.label}
                    variant="ghost"
                    size="icon"
                    aria-label={a.label}
                    className={a.tone}
                    onClick={() => setTags((t) => (t.includes(a.tag) ? t : [...t, a.tag]))}
                  >
                    <a.icon />
                  </Button>
                ))}
              </div>
            </div>
            {tags.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t} className="flex h-8 items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-s">
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() => setTags((all) => all.filter((x) => x !== t))}
                      className="flex size-5 items-center justify-center rounded-full hover:bg-pressed"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2.5 text-body-m text-muted-foreground">
          <Switch checked={allowComments} onCheckedChange={setAllowComments} />
          Allow comments
        </label>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => toast("Draft saved")}>
            Save draft
          </Button>
          <Button onClick={submit} disabled={!valid || submitting}>
            {submitting ? "Posting…" : "Post"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function SwitchRow({ label }: { label: string }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between">
      <label htmlFor={id} className="text-body-m">
        {label}
      </label>
      <Switch id={id} />
    </div>
  )
}

function Dropzone({
  type,
  onBrowse,
  onDrop,
}: {
  type: PostType
  onBrowse: () => void
  onDrop: (f: FileList | null) => void
}) {
  const [over, setOver] = useState(false)
  const what = type === "VIDEO" ? "a video" : type === "CAROUSEL" ? "up to 10 photos" : "a photo"
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onDrop(e.dataTransfer.files)
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-12 text-center transition-colors",
        over ? "border-primary bg-brand-soft" : "border-line-default bg-subtle",
      )}
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-surface text-brand-text shadow-xs">
        {type === "VIDEO" ? <Video className="size-7" /> : <ImageIcon className="size-7" />}
      </span>
      <div>
        <p className="text-title-m">Drag {what} here</p>
        <p className="text-body-s text-muted-foreground">
          {type === "VIDEO" ? "MP4 or MOV, up to 10 minutes" : "JPG, PNG or HEIC, up to 20 MB each"}
        </p>
      </div>
      <Button variant="secondary" onClick={onBrowse}>
        Browse files
      </Button>
    </div>
  )
}
