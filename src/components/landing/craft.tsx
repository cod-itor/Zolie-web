import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

import s from "./landing.module.css"
import { Avatar } from "./stage"
import { T } from "./t"
import { css } from "./ui"

/**
 * A check that draws itself left → right: a window slides open over a check that stays still (two opposite
 * translations), then the ring behind it pops. `scroll` ties the drawing to the element's view timeline instead of
 * page load. Decorative.
 */
export function DrawCheck({
  i = 0,
  scroll,
  className,
  ringClassName,
  iconClassName,
}: {
  i?: number
  scroll?: boolean
  className?: string
  ringClassName?: string
  iconClassName?: string
}) {
  return (
    <span aria-hidden="true" className={cn("relative inline-flex shrink-0 items-center justify-center", className)}>
      {ringClassName && (
        <span
          className={cn("absolute inset-0 rounded-full", !scroll && s.drawRing, ringClassName)}
          style={css({ "--i": i })}
        />
      )}
      <span className={cn("relative", scroll ? s.drawWipeScroll : s.drawWipe)} style={css({ "--i": i })}>
        <Check
          className={cn(scroll ? s.drawIconScroll : s.drawIcon, iconClassName)}
          style={css({ "--i": i })}
          strokeWidth={3}
        />
      </span>
    </span>
  )
}

/** Overlapping avatars that fan out on hover; the hovered face lifts and shows a name. */
export function AvatarFan({
  people,
  size,
  ringClassName = "ring-2 ring-surface",
}: {
  people: { name: string; en: string; km: string }[]
  size: number
  ringClassName?: string
}) {
  const mid = (people.length - 1) / 2
  return (
    <span className={s.fan}>
      {people.map((p, k) => (
        <span key={p.name} className={s.fanItem} style={css({ "--k": k - mid })}>
          <Avatar name={p.name} size={size} className={ringClassName} />
          <span className={s.fanTip}>
            <T en={p.en} km={p.km} kmClassName="font-khmer leading-[18px]" />
          </span>
        </span>
      ))}
    </span>
  )
}

/**
 * Soft iridescent glow drifting round a card's edge: the card goes inside, with a radius 2px smaller than
 * `className`'s. Two colour spots walk the 2px ring; everything else is hidden by the card.
 */
export function IrisFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(s.iris, className)}>
      {[0, 1].map((n) => (
        <span key={n} aria-hidden="true" className={s.irisX} style={css({ "--irisd": n ? "-7s" : "0s" })}>
          <span className={s.irisY}>
            <span className={cn(s.irisSpot, n === 1 && s.irisSpot2)} />
          </span>
        </span>
      ))}
      {children}
    </div>
  )
}
