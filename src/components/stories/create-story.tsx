"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Globe, ImagePlus, Star, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { photo } from "@/mocks/users"
import type { StickerType } from "@/types/api"

import { StorySticker } from "./story-sticker"

const STICKERS: { label: string; type?: StickerType }[] = [
  { label: "Question", type: "QUESTION" },
  { label: "Emoji slider", type: "EMOJI_SLIDER" },
  { label: "Countdown", type: "COUNTDOWN" },
  { label: "Place" },
  { label: "Mention" },
  { label: "Sound" },
]

/** New story editor (Figma: Create story). */
export function CreateStory() {
  const router = useRouter()
  const [img, setImg] = useState(photo("kohrong-tree"))
  const [sticker, setSticker] = useState<StickerType | null>("EMOJI_SLIDER")
  const [audience, setAudience] = useState<"everyone" | "close">("close")
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <div className="mx-auto flex w-full max-w-[840px] flex-col overflow-hidden bg-surface text-foreground md:rounded-[32px] md:border md:border-line md:shadow-lg">
      <header className="flex items-center justify-between border-b border-line px-6 py-4">
        <h1 className="text-title-l">New story</h1>
        <Link
          href="/home"
          aria-label="Close"
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle"
        >
          <X className="size-5" />
        </Link>
      </header>
      <div className="grid gap-6 p-6 md:grid-cols-[280px_1fr]">
        <div className="relative mx-auto aspect-[280/500] w-[240px] overflow-hidden rounded-[22px] bg-subtle md:w-full">
          {img.startsWith("blob:") ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={img} alt="Story preview" className="size-full object-cover" />
            </>
          ) : (
            <Image src={img} alt="Story preview" fill sizes="280px" className="object-cover" />
          )}
          <p className="absolute inset-x-0 top-[18%] text-center text-h3 text-white drop-shadow-lg">Island mode 🏝️</p>
          {sticker && (
            <div className="absolute inset-x-0 bottom-[16%] flex origin-bottom scale-[0.78] justify-center">
              <StorySticker
                preview
                sticker={{
                  type: sticker,
                  prompt:
                    sticker === "QUESTION"
                      ? "Ask me anything"
                      : sticker === "COUNTDOWN"
                        ? "Boat races"
                        : "How spicy was the crab? 🦀",
                  emoji: "🌶️",
                }}
              />
            </div>
          )}
          <Button
            variant="glass"
            size="sm"
            className="absolute top-3 right-3 bg-black/40"
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus /> Change
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="sr-only"
            aria-label="Choose photo or video"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) setImg(URL.createObjectURL(f))
            }}
          />
        </div>
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="mb-3 text-body-m text-muted-foreground">Add a sticker</legend>
            <div className="flex flex-wrap gap-2">
              {STICKERS.map((s) => {
                const on = s.type && sticker === s.type
                return (
                  <button
                    key={s.label}
                    type="button"
                    aria-pressed={!!on}
                    onClick={() => (s.type ? setSticker(on ? null : s.type) : toast(`${s.label} sticker added`))}
                    className={cn(
                      "flex h-11 items-center gap-1.5 rounded-full border px-4 text-label-l transition-colors outline-none focus-visible:shadow-focus",
                      on ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
                    )}
                  >
                    {s.label} {on && <Check className="size-4" />}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-body-m text-muted-foreground">Share with</legend>
            <RadioGroup value={audience} onValueChange={(v) => setAudience(v as typeof audience)} className="gap-2">
              {[
                {
                  v: "everyone",
                  icon: Globe,
                  t: "Everyone",
                  d: "Followers and people who can see your profile",
                  tone: "bg-subtle text-foreground",
                },
                {
                  v: "close",
                  icon: Star,
                  t: "Close friends",
                  d: "12 people · green ring",
                  tone: "bg-[#22c55e] text-white",
                },
              ].map((o) => (
                <label
                  key={o.v}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-[18px] border p-3.5 transition-colors has-focus-visible:shadow-focus",
                    audience === o.v ? "border-transparent bg-brand-soft" : "border-line hover:bg-subtle",
                  )}
                >
                  <span className={cn("flex size-10 items-center justify-center rounded-full", o.tone)}>
                    <o.icon className="size-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-title-s">{o.t}</span>
                    <span className="block text-caption text-faint">{o.d}</span>
                  </span>
                  <RadioGroupItem value={o.v} aria-label={o.t} />
                </label>
              ))}
            </RadioGroup>
            <p className="mt-3 text-caption text-faint">Disappears after 24 hours. Replies arrive in Messages.</p>
          </fieldset>
          <div className="mt-auto flex justify-end">
            <Button
              onClick={() => {
                toast.success(audience === "close" ? "Shared with close friends" : "Your story is live")
                router.push("/home")
              }}
            >
              {audience === "close" ? <Star /> : <Globe />}{" "}
              {audience === "close" ? "Share to close friends" : "Share to story"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
