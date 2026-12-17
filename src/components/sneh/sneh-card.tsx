"use client"

import { useState } from "react"
import { Briefcase, GraduationCap, Heart, MapPin, Sparkles, X } from "lucide-react"

import { RemoteImage } from "@/components/shared/remote-image"
import { initialsOf } from "@/components/shared/user-avatar"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingCardResponse } from "@/types/api"

import { interestName, lookingForLabel, nameAge } from "./sneh-data"

/** Sneh profile card with photo pager, first prompt, shared interests and actions (Figma: Sneh card). */
export function SnehCard({
  card,
  onPass,
  onIntro,
  onLike,
  onExpired,
  className,
  priority,
  static: isStatic = false,
  disabled = false,
}: {
  card: DatingCardResponse
  onPass?: () => void
  onIntro?: () => void
  onLike?: () => void
  /** Photo URL expired → refetch the owner */
  onExpired?: () => void
  className?: string
  priority?: boolean
  /** Display only (landing, previews): no pager, no buttons */
  static?: boolean
  disabled?: boolean
}) {
  const { t, locale } = useLocale()
  const [index, setIndex] = useState(0)
  const photos = card.photos.length ? card.photos : [null]
  const photo = photos[Math.min(index, photos.length - 1)]
  const prompt = card.promptAnswers[0]
  const looking = lookingForLabel(card.lookingFor)
  const shared = card.sharedInterests.length ? card.sharedInterests : card.interests.slice(0, 4)
  const title = nameAge(card)
  return (
    <article
      aria-label={title}
      className={cn(
        "flex w-full max-w-[460px] flex-col gap-3 rounded-[28px] border border-line bg-surface p-2.5 shadow-md",
        className,
      )}
    >
      <div className="relative aspect-[440/500] overflow-hidden rounded-[22px] bg-subtle">
        {!photo?.url ? (
          <NoPhoto name={card.displayName} />
        ) : (
          <RemoteImage
            key={photo?.id ?? "none"}
            src={photo?.url}
            alt={t({ en: `Photo ${index + 1} of ${card.displayName}`, km: `រូបទី ${index + 1} របស់ ${card.displayName}` })}
            fill
            sizes="(min-width: 500px) 440px, calc(100vw - 52px)"
            priority={priority}
            draggable={false}
            onExpired={onExpired}
            className="object-cover select-none"
          />
        )}
        {photos.length > 1 && (
          <div className="absolute inset-x-3 top-3 flex gap-1.5" aria-hidden="true">
            {photos.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-[3px] flex-1 rounded-full transition-colors duration-standard",
                  i === index ? "bg-white" : "bg-white/40",
                )}
              />
            ))}
          </div>
        )}
        {!isStatic && photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label={t({ en: "Previous photo", km: "រូបមុន" })}
              onClick={() => setIndex((p) => Math.max(0, p - 1))}
              className="absolute inset-y-0 left-0 w-1/3 outline-none focus-visible:bg-white/10"
            />
            <button
              type="button"
              aria-label={t({ en: "Next photo", km: "រូបបន្ទាប់" })}
              onClick={() => setIndex((p) => Math.min(photos.length - 1, p + 1))}
              className="absolute inset-y-0 right-0 w-1/3 outline-none focus-visible:bg-white/10"
            />
          </>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.85))] px-5 pt-20 pb-5 text-white">
          <h2 className="text-[30px] leading-10 font-bold tracking-[-0.02em] sm:text-[34px]">{title}</h2>
          <ul lang={locale} className="mt-2.5 flex flex-wrap gap-1.5">
            {card.distanceBand && <Chip icon={MapPin}>{card.distanceBand}</Chip>}
            {!card.distanceBand && card.city && <Chip icon={MapPin}>{card.city}</Chip>}
            {looking && <Chip icon={Heart}>{t(looking)}</Chip>}
            {card.occupation && <Chip icon={Briefcase}>{card.occupation}</Chip>}
            {card.education && <Chip icon={GraduationCap}>{card.education}</Chip>}
          </ul>
        </div>
      </div>
      {prompt && (
        <div className="rounded-[20px] bg-subtle px-4 py-3.5">
          <p
            lang={locale}
            className="text-overline text-brand-text uppercase [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
          >
            {locale === "km" && prompt.promptKm ? prompt.promptKm : prompt.promptEn}
          </p>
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
      {!prompt && card.bio && (
        <p lang={hasKhmer(card.bio) ? "km" : undefined} className="px-2 text-body-m text-muted-foreground">
          {card.bio}
        </p>
      )}
      {shared.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1.5">
          <span lang={locale} className="text-caption text-faint">
            {card.sharedInterests.length
              ? t({ en: "You both like", km: "អ្នកទាំងពីរចូលចិត្ត" })
              : t({ en: "Into", km: "ចូលចិត្ត" })}
          </span>
          {shared.map((i) => (
            <span key={i.id} lang={locale} className="rounded-full bg-brand-soft px-2.5 py-1 text-label-s text-on-soft">
              {interestName(i, locale)}
            </span>
          ))}
        </div>
      )}
      {!isStatic && (
        <div className="flex items-center gap-3 p-1.5 pt-0">
          <button
            type="button"
            onClick={onPass}
            disabled={disabled}
            aria-label={t({ en: `Pass on ${card.displayName}`, km: `រំលង ${card.displayName}` })}
            aria-keyshortcuts="ArrowLeft"
            className="flex size-14 shrink-0 press items-center justify-center rounded-full bg-subtle text-foreground transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus disabled:opacity-50"
          >
            <X className="size-6" />
          </button>
          <button
            type="button"
            onClick={onIntro}
            disabled={disabled}
            lang={locale}
            aria-keyshortcuts="I"
            className="flex h-14 flex-1 press items-center justify-center gap-2 rounded-full bg-brand-soft text-title-m text-on-soft transition-colors outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus disabled:opacity-50"
          >
            <Sparkles className="size-5" /> {t({ en: "Send intro", km: "ផ្ញើការណែនាំ" })}
          </button>
          <button
            type="button"
            onClick={onLike}
            disabled={disabled}
            aria-label={t({ en: `Like ${card.displayName}`, km: `ចូលចិត្ត ${card.displayName}` })}
            aria-keyshortcuts="ArrowRight"
            className="flex size-14 shrink-0 press items-center justify-center rounded-full bg-primary text-white shadow-brand transition-transform outline-none hover:scale-105 focus-visible:shadow-focus disabled:opacity-50"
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

export { SnehCardSkeleton } from "@/components/events/page-skeletons"

/** No photo yet: the person’s initials on a calm brand-soft surface (never a broken-image icon). */
export function NoPhoto({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex items-center justify-center bg-brand-soft text-[72px] font-bold text-on-soft",
        className,
      )}
    >
      {initialsOf(name) || "?"}
    </span>
  )
}
