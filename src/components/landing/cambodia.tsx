import Image from "next/image"
import { Check, MapPin } from "lucide-react"
import { cn } from "@/lib/utils"

import { Lotus } from "@/components/brand/lotus"

import { photo } from "./assets"
import s from "./landing.module.css"
import { T } from "./t"
import { css } from "./ui"

const ARCHES = [
  { img: "bayon-face", en: "Siem Reap", km: "សៀមរាប", h: "h-[150px] sm:h-[220px] md:h-[285px]", to: "-30px" },
  { img: "royal-palace", en: "Phnom Penh", km: "ភ្នំពេញ", h: "h-[186px] sm:h-[272px] md:h-[352px]", to: "-70px" },
  { img: "kampot-boats", en: "Kampot", km: "កំពត", h: "h-[166px] sm:h-[244px] md:h-[315px]", to: "-45px" },
  { img: "market-umbrellas", en: "Battambang", km: "បាត់ដំបង", h: "h-[138px] sm:h-[203px] md:h-[262px]", to: "-85px" },
]

const POINTS = [
  { en: "Designed and built in Phnom Penh", km: "រចនា និងបង្កើតនៅភ្នំពេញ" },
  { en: "Local places, festivals and food", km: "ទីកន្លែង ពិធីបុណ្យ និងម្ហូបក្នុងស្រុក" },
  { en: "Khmer first, English whenever you want it", km: "ខ្មែរមុនគេ អង់គ្លេសពេលណាអ្នកចង់បាន" },
]

export function MadeInCambodia() {
  return (
    <section
      id="made-in-cambodia"
      aria-labelledby="made-h"
      className="scroll-mt-16 overflow-hidden bg-cream px-4 py-20 text-ink md:px-8 md:py-28 dark:bg-ink-raised dark:text-white"
    >
      <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-12 xl:flex-row xl:justify-between xl:gap-[72px]">
        <div className="w-full xl:max-w-[480px]">
          <p
            className={cn(
              "flex items-center gap-2 text-overline text-[#9a5b00] uppercase dark:text-gold-light",
              s.reveal,
            )}
          >
            <Lotus className="h-3.5" color="#E0901A" />
            <T en="Made in Cambodia" km="ផលិតនៅកម្ពុជា" kmClassName="text-[13px] tracking-normal leading-[1.6]" />
          </p>
          <h2 id="made-h" className={cn("mt-4 text-balance", s.reveal)} style={css({ "--i": 1 })}>
            <T
              en="From Angkor to the Mekong, your feed looks like home."
              km="ពីអង្គរ ដល់ទន្លេមេគង្គ ព័ត៌មានរបស់អ្នកមើលទៅដូចផ្ទះ។"
              enClassName="block text-[34px]/[1.1] font-extrabold tracking-[-0.025em] md:text-[48px]/[1.08]"
              kmClassName="block text-[27px]/[1.65] font-bold md:text-[38px]/[1.6]"
            />
          </h2>
          <p className={cn("mt-5 text-[#5b4a6b] dark:text-white/75", s.reveal)} style={css({ "--i": 2 })}>
            <T
              en="Zolie is made for the places you go, the festivals you count down to and the food you post — in the way you actually talk."
              km="Zolie បង្កើតឡើងសម្រាប់ទីកន្លែងដែលអ្នកទៅ ពិធីបុណ្យដែលអ្នករង់ចាំ និងម្ហូបដែលអ្នកបង្ហោះ — តាមរបៀបដែលអ្នកនិយាយពិតៗ។"
              enClassName="text-body-l"
              kmClassName="text-km-body"
            />
          </p>
          <ul className="mt-6 flex flex-col gap-3">
            {POINTS.map((p, i) => (
              <li key={p.en} className={cn("flex items-center gap-3", s.reveal)} style={css({ "--i": i + 2 })}>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold text-ink">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <T en={p.en} km={p.km} enClassName="text-title-s" kmClassName="text-km-small font-semibold" />
              </li>
            ))}
          </ul>
        </div>
        <ul className="flex w-full max-w-[720px] items-end justify-center gap-2.5 md:gap-5">
          {ARCHES.map((a, i) => (
            <li key={a.img} className={cn("flex-1", s.parallax)} style={css({ "--from": "40px", "--to": a.to })}>
              <div
                className={cn(
                  "rounded-t-full rounded-b-[28px] border-[1.5px] border-[#f5a524]/55 p-1.5 md:p-2",
                  s.reveal,
                )}
                style={css({ "--i": i })}
              >
                <figure className={cn("relative overflow-hidden rounded-t-full rounded-b-[22px]", a.h)}>
                  <Image
                    src={photo(a.img)}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 170px, 25vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.75))]" />
                  <figcaption className="absolute inset-x-2 bottom-3 flex items-center justify-center gap-1 rounded-full bg-black/35 px-2 py-1 text-label-s text-white md:inset-x-auto md:left-3 md:px-3 md:py-1.5">
                    <MapPin className="hidden size-3.5 shrink-0 sm:block" />
                    <T en={a.en} km={a.km} kmClassName="leading-[1.4]" />
                  </figcaption>
                </figure>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
