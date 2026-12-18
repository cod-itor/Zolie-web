import Link from "next/link"
import { ArrowRight, Compass } from "lucide-react"
import { cn } from "@/lib/utils"

import { lotusPattern } from "@/components/brand/lotus"
import { Button } from "@/components/ui/button"

import { DrawCheck } from "./craft"
import s from "./landing.module.css"
import { MotionToggle } from "./motion"
import { HeroStage } from "./stage"
import { RevealWords, T } from "./t"
import { css } from "./ui"

const CHECKS = [
  { en: "Free to join", km: "ចូលរួមដោយឥតគិតថ្លៃ" },
  { en: "English & ខ្មែរ", km: "ខ្មែរ និង English" },
  { en: "Teens start private", km: "យុវវ័យចាប់ផ្តើមជាគណនីឯកជន" },
]

export function Hero() {
  return (
    <section
      aria-labelledby="hero-h"
      data-loop-scope
      className="relative isolate -mt-[72px] overflow-hidden bg-ink pt-[72px] text-white"
    >
      {/* atmosphere: drifting aurora + lotus pattern (both decorative) */}
      <div aria-hidden="true" className={s.aurora}>
        <span className={cn(s.blob, s.blobA)} />
        <span className={cn(s.blob, s.blobB)} />
        <span className={cn(s.blob, s.blobC)} />
      </div>
      <div aria-hidden="true" className={s.pattern} style={{ backgroundImage: lotusPattern("#ffffff", 0.07) }} />

      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-4 pt-10 pb-14 md:px-8 md:pt-14 md:pb-20 xl:grid-cols-[minmax(0,1fr)_600px] xl:gap-6 xl:px-5 xl:pt-12 xl:pb-24">
        <div className="flex flex-col items-center text-center xl:items-start xl:text-left">
          <Link
            href="#made-in-cambodia"
            className={cn(
              "inline-flex min-h-9 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pr-3 pl-1 text-label-m text-white/90 outline-none hover:bg-white/15 focus-visible:shadow-focus",
              s.liftIn,
              s.nudge,
            )}
          >
            <span
              lang="km"
              className="flex h-[26px] items-center rounded-full bg-gold px-2 font-khmer text-[12px] leading-none font-semibold text-ink"
            >
              ថ្មី
            </span>
            <T
              en="Built in Phnom Penh, for all 25 provinces"
              km="បង្កើតនៅភ្នំពេញ សម្រាប់ទាំង ២៥ ខេត្ត"
              kmClassName="leading-[1.5]"
            />
            <ArrowRight className="size-3.5" />
          </Link>

          <p
            lang="km"
            className={cn(
              "mt-5 text-gold font-display-km text-[54px] leading-[1.42] md:text-[76px] xl:text-[80px]",
              s.rise,
            )}
            style={css({ "--d": "60ms" })}
          >
            សួស្តី កម្ពុជា
          </p>
          <h1 id="hero-h" className="mt-1 max-w-[620px] text-balance">
            <span className="text-[40px]/[1.08] font-extrabold tracking-[-0.03em] md:text-[56px]/[1.05] xl:text-[60px]/[1.04]">
              <RevealWords
                en="One app for everything Cambodia shares."
                km="កម្មវិធីតែមួយ សម្រាប់អ្វីៗដែលកម្ពុជាចែករំលែក។"
                kmClassName="text-[30px]/[1.6] font-bold tracking-normal md:text-[42px]/[1.55]"
              />
            </span>
          </h1>
          <p className={cn("mt-5 max-w-[580px] text-white/75", s.liftIn)} style={css({ "--d": "380ms" })}>
            <T
              en="Your feed, Clips, 24-hour stories, chats and group chats, and what’s on this weekend — in English and Khmer. And if you’re 18+, Sneh: dating that stays separate from your main profile."
              km="ព័ត៌មាន ក្លីប រឿង ២៤ម៉ោង ការជជែក និងការជជែកជាក្រុម ព្រមទាំងកម្មវិធីចុងសប្តាហ៍ — ជាភាសាខ្មែរ និងអង់គ្លេស។ ហើយបើអ្នកអាយុ ១៨+ ស្នេហ៍៖ ការណាត់ជួបដែលនៅដាច់ដោយឡែកពីប្រវត្តិរូបចម្បងរបស់អ្នក។"
              enClassName="text-body-l md:text-[17px]/[28px]"
              kmClassName="text-km-body"
            />
          </p>
          <div
            className={cn(
              "mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center xl:justify-start",
              s.liftIn,
            )}
            style={css({ "--d": "460ms" })}
          >
            <Button size="lg" asChild className={cn("shadow-brand", s.shine, s.nudge)}>
              <Link href="/signup">
                {/* the label swaps to a short promise and back; the second label is aria-hidden so the name
                    stays "Create your free account", and both share one grid cell so the button never resizes */}
                <span className={s.swap}>
                  <span className={s.swapA}>
                    <T en="Create your free account" km="បង្កើតគណនីឥតគិតថ្លៃ" kmClassName="leading-none" />
                  </span>
                  <span className={s.swapB} aria-hidden="true">
                    <T en="Free · about a minute" km="ឥតគិតថ្លៃ · ប្រហែលមួយនាទី" kmClassName="leading-none" />
                  </span>
                </span>{" "}
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="glass" asChild>
              <Link href="/login">
                <T en="Log in" km="ចូល" kmClassName="leading-none" />
              </Link>
            </Button>
            <Link
              href="/guest"
              className={cn(
                "inline-flex h-12 items-center justify-center gap-2 rounded-full px-4 text-label-l whitespace-nowrap text-white/85 outline-none hover:text-white focus-visible:shadow-focus",
              )}
            >
              <Compass className="size-5" />
              <span className={s.uline}>
                <T en="Browse as a guest" km="មើលជាភ្ញៀវ" kmClassName="leading-none" />
              </span>
            </Link>
          </div>
          <ul
            className={cn("mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 xl:justify-start", s.liftIn)}
            style={css({ "--d": "560ms" })}
          >
            {CHECKS.map((c, i) => (
              <li key={c.en} className="flex items-center gap-1.5 text-label-m text-white/70">
                {/* each check draws itself, one after another */}
                <DrawCheck
                  i={i}
                  className="size-5"
                  ringClassName="bg-white/10"
                  iconClassName="size-3.5 text-gold-light"
                />
                <T en={c.en} km={c.km} kmClassName="text-km-small" />
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <HeroStage />
          <MotionToggle className="absolute right-0 bottom-0 z-30 md:right-2" />
        </div>
      </div>
    </section>
  )
}
