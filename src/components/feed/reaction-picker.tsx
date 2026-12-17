"use client"

import { cn } from "@/lib/utils"

import { useLocale } from "@/lib/i18n/locale"
import { REACTIONS } from "@/lib/reactions"
import type { ReactionEmoji } from "@/types/api"

/** The 7-emoji reaction bar (Figma: Reaction picker). Emoji pop in one after another. */
export function ReactionPicker({
  value,
  onPick,
  className,
}: {
  value?: ReactionEmoji | null
  onPick?: (emoji: ReactionEmoji) => void
  className?: string
}) {
  const { t, locale } = useLocale()
  return (
    <div
      role="menu"
      aria-label={t({ en: "Reactions", km: "ប្រតិកម្ម" })}
      className={cn(
        "flex animate-scale-in items-center gap-0.5 rounded-full border border-line bg-surface-raised p-1.5 shadow-lg",
        className,
      )}
    >
      {REACTIONS.map((r, i) => {
        const label = t({ en: r.label, km: r.labelKm })
        return (
          <button
            key={r.emoji}
            type="button"
            role="menuitemradio"
            aria-checked={value === r.emoji}
            aria-label={label}
            onClick={() => onPick?.(r.emoji)}
            style={{ "--i": i } as React.CSSProperties}
            className={cn(
              "group/r relative flex w-11 animate-pop justify-center rounded-full text-[28px] leading-9 outline-none stagger",
              "transition-transform duration-micro ease-spring hover:-translate-y-1 hover:scale-125 focus-visible:scale-125 focus-visible:shadow-focus motion-reduce:transform-none",
              value === r.emoji && "bg-brand-soft",
            )}
          >
            <span aria-hidden="true">{r.emoji}</span>
            <span
              lang={locale}
              className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-inverse px-2 py-0.5 text-label-s whitespace-nowrap text-inverse-foreground opacity-0 transition-opacity group-hover/r:opacity-100 group-focus-visible/r:opacity-100"
            >
              {label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
