import { cn } from "@/lib/utils"

import { Lotus } from "@/components/brand/lotus"

import s from "./landing.module.css"
import { T } from "./t"

export const css = (v: Record<string, string | number>) => v as React.CSSProperties

type Copy = { en: string; km: string }

/** Overline + heading + intro used at the top of each section. Reveals as it scrolls in. */
export function SectionHead({
  id,
  overline,
  title,
  desc,
  icon,
  align = "center",
  tone = "theme",
  className,
}: {
  id: string
  overline: Copy
  title: Copy
  desc?: Copy
  icon?: React.ReactNode
  align?: "center" | "left"
  tone?: "theme" | "dark"
  className?: string
}) {
  const dark = tone === "dark"
  return (
    <div
      className={cn(
        "flex max-w-[760px] flex-col",
        align === "center" ? "mx-auto items-center text-center" : "items-start text-left",
        className,
      )}
    >
      <p
        className={cn(
          "flex items-center gap-2 text-overline uppercase",
          dark ? "text-gold-light" : "text-brand-text",
          s.reveal,
        )}
      >
        {icon ?? <Lotus className="h-3.5" color="#F5A524" />}
        <T en={overline.en} km={overline.km} kmClassName="text-[13px] tracking-normal normal-case leading-[1.6]" />
      </p>
      <h2 id={id} className={cn("mt-4 text-balance", s.reveal)} style={css({ "--i": 1 })}>
        <T
          en={title.en}
          km={title.km}
          enClassName="block text-[34px]/[1.1] font-extrabold tracking-[-0.025em] md:text-[48px]/[1.08]"
          kmClassName="block text-[27px]/[1.65] font-bold md:text-[38px]/[1.6]"
        />
      </h2>
      {desc && (
        <p
          className={cn("mt-4 max-w-[620px]", dark ? "text-white/75" : "text-muted-foreground", s.reveal)}
          style={css({ "--i": 2 })}
        >
          <T en={desc.en} km={desc.km} enClassName="text-body-l" kmClassName="text-km-body" />
        </p>
      )}
    </div>
  )
}
