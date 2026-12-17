"use client"

import { cn } from "@/lib/utils"

import { REACTIONS } from "@/lib/reactions"
import type { ReactionType } from "@/types/api"

/** The 7-emoji reaction bar (Figma: Reaction picker). */
export function ReactionPicker({
  value,
  onPick,
  className,
}: {
  value?: ReactionType | null
  onPick?: (type: ReactionType) => void
  className?: string
}) {
  return (
    <div
      role="menu"
      aria-label="Reactions"
      className={cn(
        "flex items-center gap-0.5 rounded-full border border-line bg-surface-raised p-1.5 shadow-lg",
        "animate-in duration-150 fade-in-0 zoom-in-95 slide-in-from-bottom-2",
        className,
      )}
    >
      {REACTIONS.map((r) => (
        <button
          key={r.type}
          type="button"
          role="menuitemradio"
          aria-checked={value === r.type}
          aria-label={r.label}
          onClick={() => onPick?.(r.type)}
          className={cn(
            "group/r relative flex w-11 justify-center rounded-full text-[28px] leading-9 transition-transform duration-150 outline-none hover:-translate-y-1 hover:scale-125 focus-visible:scale-125 focus-visible:shadow-focus motion-reduce:transform-none",
            value === r.type && "bg-brand-soft",
          )}
        >
          <span aria-hidden="true">{r.emoji}</span>
          <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-inverse px-2 py-0.5 text-label-s text-inverse-foreground opacity-0 transition-opacity group-hover/r:opacity-100 group-focus-visible/r:opacity-100">
            {r.label}
          </span>
        </button>
      ))}
    </div>
  )
}
