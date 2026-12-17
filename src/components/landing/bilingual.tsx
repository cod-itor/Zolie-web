import { Bell, Calendar, Heart, House, Languages, MessageSquareText, SquarePlay } from "lucide-react"
import { cn } from "@/lib/utils"

import s from "./landing.module.css"
import { LangSwitch } from "./language"
import { T } from "./t"
import { css } from "./ui"

const MENU = [
  { icon: House, en: "Home", km: "ទំព័រដើម" },
  { icon: SquarePlay, en: "Clips", km: "ក្លីប" },
  { icon: MessageSquareText, en: "Messages", km: "សារ" },
  { icon: Calendar, en: "Events", km: "ព្រឹត្តិការណ៍" },
  { icon: Heart, en: "Sneh", km: "ស្នេហ៍" },
  { icon: Bell, en: "Notifications", km: "ការជូនដំណឹង" },
]

/** The same menu in English and Khmer, cross-fading (decorative). */
function MenuCard({ lang }: { lang: "en" | "km" }) {
  const km = lang === "km"
  return (
    <div lang={lang} className={cn("absolute inset-0 flex flex-col p-5", km ? s.langB : s.langA)}>
      <p className={cn("text-white/60", km ? "font-khmer text-[13px] leading-[1.7]" : "text-label-m")}>
        {km ? "អាទិត្យ ១៥ វិច្ឆិកា · ៧:០០ ល្ងាច" : "Sun 15 Nov · 7:00 PM"}
      </p>
      <p className={cn("mt-1 text-white", km ? "font-khmer text-[22px] leading-[1.6] font-bold" : "text-h3")}>
        {km ? "សួស្តីពេលល្ងាច ស្រីពេជ្រ" : "Good evening, Sreypich"}
      </p>
      <ul className="mt-4 flex flex-col gap-1">
        {MENU.map((m, i) => (
          <li
            key={m.en}
            className={cn(
              "flex items-center gap-3 rounded-[14px] px-3 py-2.5",
              i === 0 ? "bg-white/15 text-white" : "text-white/80",
            )}
          >
            <m.icon className="size-[18px]" />
            <span className={km ? "font-khmer text-[15px] leading-[1.7]" : "text-title-s"}>{km ? m.km : m.en}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Bilingual() {
  return (
    <section
      id="bilingual"
      aria-labelledby="bilingual-h"
      data-loop-scope
      className="relative isolate scroll-mt-16 overflow-hidden bg-[#24094f] px-4 py-20 text-white md:px-8 md:py-28"
    >
      <span
        aria-hidden="true"
        className="absolute -right-40 -bottom-60 -z-10 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(245_165_36/0.28),transparent)]"
      />
      <span
        aria-hidden="true"
        className="absolute -top-60 -left-40 -z-10 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(124_58_237/0.45),transparent)]"
      />
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <p className={cn("flex items-center gap-2 text-overline text-gold-light uppercase", s.reveal)}>
            <Languages className="size-4" />
            <T en="Bilingual" km="ពីរភាសា" kmClassName="text-[13px] tracking-normal leading-[1.6]" />
          </p>
          <p
            lang="km"
            aria-hidden="true"
            className={cn("mt-2 text-gold font-display-km text-[88px] leading-[1.45] md:text-[120px]", s.reveal)}
            style={css({ "--i": 1 })}
          >
            ខ្មែរ
          </p>
          <h2 id="bilingual-h" className={cn("text-balance", s.reveal)} style={css({ "--i": 2 })}>
            <T
              en="Speaks Khmer and English."
              km="និយាយភាសាខ្មែរ និងអង់គ្លេស។"
              enClassName="block text-[34px]/[1.1] font-extrabold tracking-[-0.025em] md:text-[48px]/[1.08]"
              kmClassName="block text-[27px]/[1.65] font-bold md:text-[38px]/[1.6]"
            />
          </h2>
          <p className={cn("mt-4 max-w-[560px] text-white/80", s.reveal)} style={css({ "--i": 3 })}>
            <T
              en="Switch any time and the whole app follows: menus, dates, numbers and messages. Khmer gets taller lines, so vowels and subscripts are never cut off."
              km="ប្តូរបានគ្រប់ពេល ហើយកម្មវិធីទាំងមូលប្តូរតាម៖ ម៉ឺនុយ កាលបរិច្ឆេទ លេខ និងសារ។ អក្សរខ្មែរមានគម្លាតបន្ទាត់ខ្ពស់ជាង ដូច្នេះស្រៈ និងជើងអក្សរមិនដែលត្រូវកាត់ទេ។"
              enClassName="text-body-l"
              kmClassName="text-km-body"
            />
          </p>
          <div className={cn("mt-7 flex flex-wrap items-center gap-3", s.reveal)} style={css({ "--i": 4 })}>
            <span className="text-label-m text-white/70">
              <T en="Try it on this page:" km="សាកល្បងនៅលើទំព័រនេះ៖" kmClassName="text-km-small" />
            </span>
            <LangSwitch />
          </div>
        </div>
        <div
          aria-hidden="true"
          className={cn(
            "relative mx-auto h-[440px] w-full max-w-[340px] overflow-hidden rounded-[32px] border border-white/15 bg-white/[0.07] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.6)]",
            s.revealScale,
          )}
        >
          <MenuCard lang="en" />
          <MenuCard lang="km" />
        </div>
      </div>
    </section>
  )
}
