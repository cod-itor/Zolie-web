"use client"

import { useState } from "react"
import Image from "next/image"
import { Briefcase, Heart, MapPin, Sparkles, X } from "lucide-react"
import { cn } from "@/lib/utils"

import { VerifiedBadge } from "@/components/shared/bits"
import { hasKhmer } from "@/lib/format"
import type { DatingCardResponse } from "@/types/api"

/** Sneh profile card with photo pager, prompt and actions (Figma: Sneh card). */
export function SnehCard({
  card,
  onPass,
  onIntro,
  onLike,
  className,
  static: isStatic = false,
}: {
  card: DatingCardResponse
  onPass?: () => void
  onIntro?: () => void
  onLike?: () => void
  className?: string
  static?: boolean
}) {
  const [photo, setPhoto] = useState(0)
  const prompt = card.prompts[0]
  return (
    <article
      aria-label={`${card.name}, ${card.age}`}
      className={cn(
        "flex w-full max-w-[460px] flex-col gap-3 rounded-[28px] border border-line bg-surface p-2.5 shadow-md",
        className,
      )}
    >
      <div className="relative aspect-[440/500] overflow-hidden rounded-[22px] bg-subtle">
        <Image
          src={card.photos[photo]}
          alt={`Photo ${photo + 1} of ${card.name}`}
          fill
          sizes="460px"
          className="object-cover"
          priority={!isStatic}
        />
        <div className="absolute inset-x-3 top-3 flex gap-1.5" aria-hidden="true">
          {card.photos.map((_, i) => (
            <span key={i} className={cn("h-[3px] flex-1 rounded-full", i === photo ? "bg-white" : "bg-white/40")} />
          ))}
        </div>
        {!isStatic && card.photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setPhoto((p) => Math.max(0, p - 1))}
              className="absolute inset-y-0 left-0 w-1/3 outline-none focus-visible:bg-white/10"
            />
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setPhoto((p) => Math.min(card.photos.length - 1, p + 1))}
              className="absolute inset-y-0 right-0 w-1/3 outline-none focus-visible:bg-white/10"
            />
          </>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.85))] px-5 pt-20 pb-5 text-white">
          <h2 className="flex items-center gap-2 text-[34px] leading-10 font-bold tracking-[-0.02em]">
            {card.name}, {card.age} {card.isVerified && <VerifiedBadge className="size-5" />}
          </h2>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            <Chip icon={MapPin}>{card.distanceRange}</Chip>
            <Chip icon={Heart}>{card.lookingFor}</Chip>
            {card.job && <Chip icon={Briefcase}>{card.job}</Chip>}
          </ul>
        </div>
      </div>
      {prompt && (
        <div className="rounded-[20px] bg-subtle px-4 py-3.5">
          <p className="text-overline text-brand-text uppercase">{prompt.promptEn}</p>
          <p
            lang={hasKhmer(prompt.answer) ? "km" : undefined}
            className={cn(
              "mt-1 text-foreground",
              hasKhmer(prompt.answer) ? "font-khmer text-km-title" : "text-title-l",
            )}
          >
            {prompt.answer}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 px-1.5">
        <span className="text-caption text-faint">You both like</span>
        {card.sharedInterests.map((i) => (
          <span key={i} className="rounded-full bg-brand-soft px-2.5 py-1 text-label-s text-on-soft">
            {i}
          </span>
        ))}
      </div>
      {!isStatic && (
        <div className="flex items-center gap-3 p-1.5 pt-0">
          <button
            type="button"
            onClick={onPass}
            aria-label={`Pass on ${card.name}`}
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-subtle text-foreground transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus"
          >
            <X className="size-6" />
          </button>
          <button
            type="button"
            onClick={onIntro}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-brand-soft text-title-m text-on-soft transition-colors outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus"
          >
            <Sparkles className="size-5" /> Send intro
          </button>
          <button
            type="button"
            onClick={onLike}
            aria-label={`Like ${card.name}`}
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-brand transition-transform outline-none hover:scale-105 focus-visible:shadow-focus"
          >
            <Heart className="size-6" />
          </button>
        </div>
      )}
    </article>
  )
}

function Chip({ icon: Icon, children }: { icon: typeof Heart; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-label-s backdrop-blur-sm">
      <Icon className="size-3.5" /> {children}
    </li>
  )
}
