import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, Heart, X } from "lucide-react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"

import { av } from "./assets"
import { IrisFrame } from "./craft"
import s from "./landing.module.css"
import { T } from "./t"
import { css } from "./ui"

const POINTS = [
  { en: "Adults only — anyone under 18 is removed", km: "សម្រាប់មនុស្សពេញវ័យប៉ុណ្ណោះ — យើងដកអ្នកអាយុក្រោម ១៨ ចេញ" },
  { en: "Five thoughtful picks a day, no spam", km: "ប្រាំនាក់ក្នុងមួយថ្ងៃ គ្មានសារឥតបានការ" },
  { en: "Distance shows as a range, never your exact spot", km: "ចម្ងាយបង្ហាញជាចន្លោះ មិនមែនទីតាំងពិតប្រាកដរបស់អ្នកទេ" },
  { en: "Pause any time — your matches and chats stay", km: "ផ្អាកបានគ្រប់ពេល — ការផ្គូផ្គង និងការជជែករបស់អ្នកនៅដដែល" },
]

/* Demo profiles for the card deck (stock photos from the demo set) */
const DECK = [
  {
    img: "sophea",
    name: "Sophea, 26",
    job: ["Architect", "ស្ថាបត្យករ"],
    dist: ["2–5 km away", "ចម្ងាយ ២–៥ គ.ម"],
    chips: [
      ["☕", "Coffee", "កាហ្វេ"],
      ["📷", "Photography", "ការថតរូប"],
    ],
    delay: "0s",
    pos: 0,
  },
  {
    img: "dara",
    name: "Dara, 28",
    job: ["Photographer", "អ្នកថតរូប"],
    dist: ["5–10 km away", "ចម្ងាយ ៥–១០ គ.ម"],
    chips: [
      ["🏍️", "Road trips", "ធ្វើដំណើរ"],
      ["🍜", "Street food", "ម្ហូបតាមផ្លូវ"],
    ],
    delay: "-8s",
    pos: 1,
  },
  {
    img: "chanthy",
    name: "Chanthy, 25",
    job: ["Teacher", "គ្រូបង្រៀន"],
    dist: ["1–2 km away", "ចម្ងាយ ១–២ គ.ម"],
    chips: [
      ["📚", "Books", "សៀវភៅ"],
      ["🎶", "Music", "តន្ត្រី"],
    ],
    delay: "-4s",
    pos: 2,
  },
] as const

function Deck() {
  return (
    <div className="relative mx-auto h-[440px] w-[290px] sm:h-[470px] sm:w-[320px]" aria-hidden="true">
      <div className={cn("relative h-[400px] sm:h-[430px]", s.deck)}>
        {DECK.map((d) => (
          <div
            key={d.img}
            className={cn(
              "absolute inset-0 overflow-hidden rounded-[28px] bg-[#2a0f4f] shadow-[0_30px_70px_-20px_rgb(0_0_0/0.55)]",
              s.deckCard,
            )}
            style={css({ "--deck-delay": d.delay, "--pos": d.pos })}
          >
            <Image src={av(d.img)} alt="" fill sizes="320px" className="object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(13_6_32/0.9))] px-5 pt-16 pb-5 text-white">
              <p className="text-[24px] font-extrabold">{d.name}</p>
              <p className="text-body-s text-white/80">
                <T en={`${d.job[0]} · ${d.dist[0]}`} km={`${d.job[1]} · ${d.dist[1]}`} kmClassName="text-km-small" />
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {d.chips.map(([e, en, km]) => (
                  <span key={en} className="rounded-full bg-white/20 px-2.5 py-1 text-label-s">
                    {e} <T en={en} km={km} kmClassName="leading-none" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25">
          <X className="size-6" />
        </span>
        <span className="flex size-14 items-center justify-center rounded-full bg-white text-[#f43f6e] shadow-lg">
          <Heart className="size-6 fill-current" />
        </span>
      </div>
    </div>
  )
}

export function SnehSpotlight() {
  return (
    <section aria-labelledby="sneh-h" data-loop-scope className="bg-canvas px-4 pb-20 md:px-8 md:pb-28">
      {/* a soft iridescent glow drifts round the card's edge */}
      <IrisFrame className={cn("mx-auto max-w-[1240px] rounded-[34px] md:rounded-[42px]", s.revealScale)}>
        <div
          id="sneh"
          className="relative isolate grid scroll-mt-24 items-center gap-10 overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#f43f6e,#7b2ff2_55%,#2a0f4f)] px-6 py-12 text-white md:rounded-[40px] md:px-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_380px] xl:px-16"
        >
          {/* static glow (a radial gradient — no blur filter) */}
          <span
            aria-hidden="true"
            className="absolute -top-40 -right-20 -z-10 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgb(255_219_140/0.4),transparent)]"
          />
          <div>
            <p className={cn("flex items-center gap-2 text-overline text-white/85 uppercase", s.reveal)}>
              <Heart className="size-4 fill-current" />
              <T en="Sneh · 18+" km="ស្នេហ៍ · ១៨+" kmClassName="text-[13px] tracking-normal leading-[1.6]" />
            </p>
            <h2 id="sneh-h" className={cn("mt-4 text-balance", s.reveal)} style={css({ "--i": 1 })}>
              <T
                en="Dating that stays out of your feed."
                km="ការណាត់ជួប ដែលមិនលាយឡំជាមួយព័ត៌មានរបស់អ្នក។"
                enClassName="block text-[34px]/[1.1] font-extrabold tracking-[-0.025em] md:text-[48px]/[1.08]"
                kmClassName="block text-[27px]/[1.65] font-bold md:text-[36px]/[1.6]"
              />
            </h2>
            <p className={cn("mt-4 max-w-[560px] text-white/85", s.reveal)} style={css({ "--i": 2 })}>
              <T
                en="Sneh has its own dating profile, apart from your main profile and feed. You can even hide it from people you follow."
                km="ស្នេហ៍មានប្រវត្តិរូបណាត់ជួបផ្ទាល់ខ្លួន ដាច់ដោយឡែកពីប្រវត្តិរូប និងព័ត៌មានរបស់អ្នក។ អ្នកថែមទាំងអាចលាក់វាពីអ្នកដែលអ្នកតាមដានបានទៀតផង។"
                enClassName="text-body-l"
                kmClassName="text-km-body"
              />
            </p>
            <ul className="mt-6 flex flex-col gap-3">
              {POINTS.map((p, i) => (
                <li key={p.en} className={cn("flex items-start gap-3", s.reveal)} style={css({ "--i": i + 2 })}>
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/20">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <T en={p.en} km={p.km} enClassName="text-body-m" kmClassName="text-km-small" />
                </li>
              ))}
            </ul>
            <Button asChild size="lg" variant="white" className={cn("mt-8", s.shine, s.nudge)}>
              <Link href="/sneh">
                <T en="Try Sneh" km="សាកល្បងស្នេហ៍" kmClassName="leading-none" /> <ArrowRight />
              </Link>
            </Button>
          </div>
          <Deck />
        </div>
      </IrisFrame>
    </section>
  )
}
