import { cn } from "@/lib/utils"

import s from "./landing.module.css"

/**
 * Bilingual text for the landing page. Both languages are in the HTML; CSS shows the one picked with the EN / ខ្មែរ
 * switch (`<html data-zl>`), so sections stay server components and switching costs no JavaScript or re-render.
 * The hidden language is display:none, so screen readers only read the visible one.
 */
export function T({
  en,
  km,
  className,
  enClassName,
  kmClassName,
}: {
  en: React.ReactNode
  km: React.ReactNode
  className?: string
  enClassName?: string
  kmClassName?: string
}) {
  return (
    <>
      <span lang="en" className={cn(s.en, className, enClassName)}>
        {en}
      </span>
      <span lang="km" className={cn(s.km, className, kmClassName)}>
        {km}
      </span>
    </>
  )
}

/** English headline split into words that rise in one after another. Khmer rises as one line (it breaks inside
 *  phrases, so it can't be split into unbreakable word boxes). */
export function RevealWords({ en, km, kmClassName }: { en: string; km: string; kmClassName?: string }) {
  return (
    <>
      <span lang="en" className={s.en}>
        {en.split(" ").map((w, i) => (
          <span key={i}>
            <span className={s.word} style={{ "--i": i } as React.CSSProperties}>
              {w}
            </span>{" "}
          </span>
        ))}
      </span>
      <span
        lang="km"
        className={cn(s.km, s.rise, "block", kmClassName)}
        style={{ "--d": "120ms" } as React.CSSProperties}
      >
        {km}
      </span>
    </>
  )
}
