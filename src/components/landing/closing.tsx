import Link from "next/link"
import { ArrowRight, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { LotusBand, lotusPattern } from "@/components/brand/lotus"
import { Button } from "@/components/ui/button"

import { IrisFrame } from "./craft"
import s from "./landing.module.css"
import { LangSwitch } from "./language"
import { T } from "./t"
import { css } from "./ui"

export function JoinCta() {
  return (
    <section aria-labelledby="join-h" data-loop-scope className="bg-ink px-4 pt-10 pb-16 md:px-8 md:pt-16 md:pb-24">
      <IrisFrame className={cn("mx-auto max-w-[1240px] rounded-[34px] md:rounded-[42px]", s.revealScale)}>
        <div className="relative isolate flex flex-col items-center overflow-hidden rounded-[32px] bg-[linear-gradient(120deg,#6d28d9,#be185d_55%,#e11d48)] px-5 py-14 text-center text-white md:rounded-[40px] md:px-16 md:py-[88px]">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ backgroundImage: lotusPattern("#ffffff", 0.09) }}
          />
          <span
            aria-hidden="true"
            className="absolute -top-[260px] -right-[120px] -z-10 size-[560px] rounded-full bg-[radial-gradient(closest-side,rgb(255_219_140/0.38),transparent)]"
          />
          <p
            lang="km"
            aria-hidden="true"
            className={cn("font-display-km text-[44px] leading-[1.45] md:text-[72px]", s.reveal)}
          >
            ចូលរួមជាមួយយើង
          </p>
          <h2 id="join-h" className={cn("mt-1 text-balance", s.reveal)} style={css({ "--i": 1 })}>
            <T
              en="Your feed, your language, your people."
              km="ព័ត៌មាន ភាសា និងមនុស្សរបស់អ្នក។"
              enClassName="block text-[30px]/[1.15] font-extrabold tracking-[-0.025em] md:text-[48px]/[1.08]"
              kmClassName="block text-[26px]/[1.65] font-bold md:text-[36px]/[1.6]"
            />
          </h2>
          <p className={cn("mt-4 max-w-[580px] text-white/90", s.reveal)} style={css({ "--i": 2 })}>
            <T
              en="Free to join and takes about a minute. Sign up with email or Google — or look around as a guest first."
              km="ចូលរួមដោយឥតគិតថ្លៃ ហើយចំណាយពេលប្រហែលមួយនាទី។ ចុះឈ្មោះដោយអ៊ីមែល ឬ Google — ឬមើលជាភ្ញៀវជាមុនសិន។"
              enClassName="text-body-l"
              kmClassName="text-km-body"
            />
          </p>
          <div
            className={cn("mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row", s.reveal)}
            style={css({ "--i": 3 })}
          >
            <Button size="lg" variant="white" asChild className={cn(s.shine, s.nudge)}>
              <Link href="/signup">
                <T en="Create your free account" km="បង្កើតគណនីឥតគិតថ្លៃ" kmClassName="leading-none" /> <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="glass" asChild>
              <Link href="/login">
                <T en="Log in" km="ចូល" kmClassName="leading-none" />
              </Link>
            </Button>
          </div>
          <Link
            href="/guest"
            className={cn(
              "mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-label-l text-white/90 outline-none focus-visible:shadow-focus",
              s.nudge,
            )}
          >
            <span className={s.uline}>
              <T en="Browse as a guest" km="មើលជាភ្ញៀវ" kmClassName="leading-none" />
            </span>
            <ArrowRight className="size-4" />
          </Link>
          <p className="mt-8 flex items-center gap-2 text-body-s text-white/80">
            <Smartphone className="size-4 shrink-0" />
            <T en="Android app coming soon" km="កម្មវិធី Android នឹងមកដល់ឆាប់ៗ" kmClassName="text-km-small" />
          </p>
        </div>
      </IrisFrame>
    </section>
  )
}

const FOOTER = [
  {
    h: { en: "Zolie", km: "Zolie" },
    links: [
      { en: "Feed", km: "ព័ត៌មាន", href: "#feed" },
      { en: "Clips", km: "ក្លីប", href: "#clips" },
      { en: "Stories", km: "រឿង", href: "#stories" },
      { en: "Chats", km: "ការជជែក", href: "#chats" },
      { en: "Events", km: "ព្រឹត្តិការណ៍", href: "#events" },
      { en: "Sneh", km: "ស្នេហ៍", href: "#sneh" },
    ],
  },
  {
    h: { en: "Account", km: "គណនី" },
    links: [
      { en: "Create account", km: "បង្កើតគណនី", href: "/signup" },
      { en: "Log in", km: "ចូល", href: "/login" },
      { en: "Log in with email code", km: "ចូលដោយលេខកូដអ៊ីមែល", href: "/login/code" },
      { en: "Forgot password", km: "ភ្លេចពាក្យសម្ងាត់", href: "/forgot-password" },
      { en: "Browse as a guest", km: "មើលជាភ្ញៀវ", href: "/guest" },
    ],
  },
  {
    h: { en: "About", km: "អំពី" },
    links: [
      { en: "Safety", km: "សុវត្ថិភាព", href: "#safety" },
      { en: "Khmer and English", km: "ខ្មែរ និងអង់គ្លេស", href: "#bilingual" },
      { en: "Made in Cambodia", km: "ផលិតនៅកម្ពុជា", href: "#made-in-cambodia" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="relative bg-[#08031a] px-4 pt-14 pb-10 text-white md:px-8 md:pt-16">
      <LotusBand className="absolute inset-x-0 top-0" />
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col gap-10 xl:flex-row xl:justify-between">
          <div className="max-w-[340px]">
            <Logo href="/" wordmarkClassName="text-white" />
            <p className="mt-4 text-white/65">
              <T
                en="Feed, Clips, stories, chats, events and Sneh. One app for everything Cambodia shares."
                km="ព័ត៌មាន ក្លីប រឿង ការជជែក ព្រឹត្តិការណ៍ និងស្នេហ៍។ កម្មវិធីតែមួយ សម្រាប់អ្វីៗដែលកម្ពុជាចែករំលែក។"
                enClassName="text-body-m"
                kmClassName="text-km-small"
              />
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 xl:gap-[72px]">
            {FOOTER.map((col) => (
              <div key={col.h.en}>
                <h2 className="text-title-s">
                  <T en={col.h.en} km={col.h.km} kmClassName="text-km-small font-semibold" />
                </h2>
                <ul className="mt-3.5 flex flex-col gap-1">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-flex min-h-11 items-center rounded-md text-white/65 outline-none hover:text-white focus-visible:shadow-focus md:min-h-9"
                      >
                        <span className={s.uline}>
                          <T en={l.en} km={l.km} enClassName="text-body-m" kmClassName="text-km-small" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-white/55">
            <T
              en="© 2026 Zolie. Made with care in Phnom Penh."
              km="© ២០២៦ Zolie។ បង្កើតដោយយកចិត្តទុកដាក់នៅភ្នំពេញ។"
              enClassName="text-body-s"
              kmClassName="text-km-small"
            />
          </p>
          <LangSwitch className="self-start sm:self-auto" />
        </div>
      </div>
    </footer>
  )
}
