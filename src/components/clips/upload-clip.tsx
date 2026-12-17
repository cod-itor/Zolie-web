"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Check, Globe, MapPin, Music, Smile, Upload, UserPlus, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { photo } from "@/mocks/users"

const STEPS = ["Select", "Details", "Post"]

/** New clip flow (Figma: Upload clip · Select / Processing / Ready). */
export function UploadClip() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const [caption, setCaption] = useState("Fishing boats coming home, Kampot river 🛶 #Kampot")
  const [cover, setCover] = useState(1)
  const [tags, setTags] = useState(["Kampot", "Original sound"])
  const fileRef = useRef<HTMLInputElement>(null)
  const ready = progress >= 100

  useEffect(() => {
    if (step !== 1 || ready) return
    const t = setTimeout(() => setProgress((p) => Math.min(100, p + 7)), 220)
    return () => clearTimeout(t)
  }, [step, progress, ready])

  return (
    <div className="flex flex-col gap-5">
      <ol className="flex items-center gap-3" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className="flex flex-1 items-center gap-2 last:flex-none"
            aria-current={i === step ? "step" : undefined}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-label-s",
                i < step || (i === 1 && ready && step > 1)
                  ? "bg-primary text-white"
                  : i === step
                    ? "bg-primary text-white"
                    : "bg-subtle text-muted-foreground",
              )}
            >
              {i < step ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn("text-label-m", i <= step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
            {i < STEPS.length - 1 && (
              <span className={cn("h-0.5 flex-1 rounded-full", i < step ? "bg-primary" : "bg-subtle")} />
            )}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[24px] border-2 border-dashed border-line-default bg-subtle px-6 py-16 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-surface text-pink shadow-xs">
            <Upload className="size-7" />
          </span>
          <div>
            <p className="text-title-l">Select a vertical video</p>
            <p className="mt-1 text-body-s text-muted-foreground">MP4 or MOV · up to 90 seconds · 9:16 looks best</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="sr-only"
            aria-label="Choose a video"
            onChange={(e) => e.target.files?.length && setStep(1)}
          />
          <div className="flex gap-2">
            <Button onClick={() => fileRef.current?.click()}>Choose video</Button>
            <Button variant="outline" onClick={() => setStep(1)}>
              Use a sample clip
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-[226px_1fr]">
          <div className="relative mx-auto aspect-[226/402] w-[200px] overflow-hidden rounded-[22px] bg-black sm:w-full">
            <Image
              src={photo("kampot-boats")}
              alt="Clip preview"
              fill
              sizes="226px"
              className={cn("object-cover", !ready && "opacity-60")}
            />
            {!ready && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#170b2e]/45 text-center text-white"
                aria-live="polite"
              >
                <span
                  className="size-14 animate-spin rounded-full border-4 border-white/30 border-t-white"
                  aria-hidden="true"
                />
                <p className="text-title-m">Processing… {progress}%</p>
                <p className="px-4 text-caption text-white/80">Getting it ready for slow connections</p>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="clip-caption" className="sr-only">
                Caption
              </label>
              <textarea
                id="clip-caption"
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, 2200))}
                className="w-full resize-none bg-transparent text-body-l outline-none"
              />
              <p className="text-right text-caption text-faint">{caption.length} / 2,200</p>
            </div>
            <fieldset className="flex items-center gap-3">
              <legend className="sr-only">Cover</legend>
              <span className="text-body-m text-muted-foreground" aria-hidden="true">
                Cover
              </span>
              {[0, 1, 2, 3].map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Cover frame ${i + 1}`}
                  aria-pressed={cover === i}
                  onClick={() => setCover(i)}
                  className={cn(
                    "relative h-[72px] w-[40px] overflow-hidden rounded-[10px] outline-none focus-visible:shadow-focus",
                    cover === i && "ring-[3px] ring-primary",
                  )}
                >
                  <Image
                    src={photo("kampot-boats")}
                    alt=""
                    fill
                    sizes="40px"
                    className="object-cover"
                    style={{ objectPosition: `${i * 30}% 50%` }}
                  />
                </button>
              ))}
            </fieldset>
            <div className="flex flex-col gap-3 rounded-[18px] border border-line p-4">
              <div className="flex items-center justify-between">
                <span className="text-body-m text-muted-foreground">Add to your post</span>
                <div className="flex">
                  {[
                    [UserPlus, "Tag people", "text-mekong"],
                    [MapPin, "Add location", "text-pink"],
                    [Music, "Add sound", "text-brand-text"],
                    [Smile, "Feeling", "text-sun"],
                  ].map(([Icon, label, tone]) => {
                    const I = Icon as typeof UserPlus
                    return (
                      <Button
                        key={label as string}
                        variant="ghost"
                        size="icon"
                        aria-label={label as string}
                        className={tone as string}
                      >
                        <I />
                      </Button>
                    )
                  })}
                </div>
              </div>
              <ul className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t} className="flex h-8 items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-s">
                    {t === "Kampot" ? <MapPin className="size-3.5" /> : <Music className="size-3.5" />} {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() => setTags((a) => a.filter((x) => x !== t))}
                      className="flex size-5 items-center justify-center rounded-full hover:bg-pressed"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <p className="flex items-center gap-3 text-body-m text-muted-foreground">
              Audience
              <span className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-soft px-3 text-label-s text-on-soft">
                <Globe className="size-3.5" /> Public
              </span>
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <label className="flex items-center gap-2.5 text-body-m text-muted-foreground">
          <Switch defaultChecked /> Allow comments
        </label>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => toast("Draft saved")}>
            Save draft
          </Button>
          <Button
            disabled={step === 0 || !ready}
            onClick={() => {
              setStep(2)
              toast.success("Your clip is live 🎬")
              router.push("/clips")
            }}
          >
            {step === 1 && !ready ? "Post when ready" : "Post clip"}
          </Button>
        </div>
      </div>
    </div>
  )
}
