"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Check, ChevronRight, Globe, Heart, MessageCircle, ShieldCheck, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { lotusPattern } from "@/components/brand/lotus"
import { UserAvatar } from "@/components/shared/user-avatar"
import { useSession } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"

import a from "./auth.module.css"
import { useAuthMotion } from "./auth-motion"

const photo = (name: string) => `/images/photos/${name}.webp`
const av = (name: string) => `/images/avatars/${name}.webp`
type Text = string | Copy
const css = (v: Record<string, string | number>) => v as React.CSSProperties

/** Text that may be bilingual */
function useText() {
  const { t } = useLocale()
  return (v: Text) => (typeof v === "string" ? v : t(v))
}

/** Bilingual text for server-rendered asides (pages pass `<Tx en km />`). */
export function Tx({ en, km }: Copy) {
  const { t, locale } = useLocale()
  return <span lang={locale}>{t({ en, km })}</span>
}

/**
 * Two-panel auth layout (Figma: Log in / Sign up · Desktop).
 * Left: brand panel with a live UI collage. Right: top bar, form card, contextual aside, footer.
 * On phones the brand panel becomes a short gradient header above a sheet.
 */
export function AuthShell({
  children,
  aside,
  topPrompt,
  topLink,
  compact = false,
}: {
  children: React.ReactNode
  aside?: React.ReactNode
  topPrompt: Text
  topLink: { label: Text; href: string }
  /** Phones: a slim logo + language bar instead of the photo collage (sign-up steps after the first),
   *  so the form and its main button stay in the thumb zone */
  compact?: boolean
}) {
  const { t, locale } = useLocale()
  const session = useSession()
  const tx = useText()
  // Mid sign-up (or already signed in): offer "Not you? Log out" instead of "Log in"
  const signedIn = !!session.account
  return (
    <div className="flex min-h-dvh bg-background">
      <BrandPanel />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileBrandHeader compact={compact} />
        <header className="hidden h-[84px] items-center gap-4 px-9 lg:flex">
          <Link
            href="/"
            className="group flex items-center gap-2 rounded-full text-label-l font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
          >
            <ArrowLeft className="size-5 transition-transform duration-standard group-hover:-translate-x-0.5" />{" "}
            {t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}
          </Link>
          <div className="ml-auto flex items-center gap-4">
            <LangToggle />
            {signedIn ? (
              <>
                <span className="text-body-l text-muted-foreground">
                  {session.account?.email ?? session.me?.username ?? ""}
                </span>
                <button
                  type="button"
                  onClick={() => void session.signOut()}
                  className="flex h-9 press items-center rounded-full bg-brand-soft px-3.5 text-label-m text-on-soft outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus"
                >
                  {t({ en: "Not you? Log out", km: "មិនមែនអ្នក? ចាកចេញ" })}
                </button>
              </>
            ) : (
              <>
                <span lang={locale} className="text-body-l text-muted-foreground">
                  {tx(topPrompt)}
                </span>
                <Link
                  href={topLink.href}
                  className="flex h-9 press items-center rounded-full bg-brand-soft px-3.5 text-label-m text-on-soft outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus"
                >
                  {tx(topLink.label)}
                </Link>
              </>
            )}
          </div>
        </header>
        <main className="flex flex-1 items-start justify-center gap-7 px-0 pb-6 lg:items-center lg:px-9">
          <div
            className={cn(
              "relative z-10 -mt-6 w-full rounded-t-[28px] bg-background px-5 pt-7 pb-6 sm:mx-auto sm:mt-6 sm:max-w-[480px] sm:rounded-[32px] sm:border sm:border-line sm:bg-surface sm:p-10 sm:shadow-lg lg:mt-0 [@media(max-height:700px)]:pt-5",
              a.cardIn,
            )}
          >
            <div className={a.stepIn}>{children}</div>
          </div>
          {aside && (
            <div className={cn("hidden w-[300px] shrink-0 flex-col gap-4 min-[1360px]:flex", a.stepIn)}>{aside}</div>
          )}
        </main>
        <footer className="flex flex-col items-center gap-2 px-9 pb-6 text-body-s text-muted-foreground sm:flex-row sm:justify-between">
          <nav aria-label="Legal" className="flex gap-5">
            {/* only pages that exist (no separate Terms / Privacy pages yet) */}
            {[
              { en: "Help", km: "ជំនួយ", href: "/settings/help" },
              { en: "Safety", km: "សុវត្ថិភាព", href: "/#safety" },
            ].map((l) => (
              <Link
                key={l.en}
                href={l.href}
                lang={locale}
                className="inline-flex min-h-11 items-center hover:text-foreground hover:underline sm:min-h-6"
              >
                {t(l)}
              </Link>
            ))}
          </nav>
          <p lang={locale} className="hidden items-center gap-1.5 sm:flex">
            <ShieldCheck className="size-4" />{" "}
            {t({ en: "Protected with email codes · © 2026 Zolie", km: "ការពារដោយលេខកូដអ៊ីមែល · © ២០២៦ Zolie" })}
          </p>
        </footer>
      </div>
    </div>
  )
}

function LangToggle() {
  const { locale, setLocale } = useLocale()
  return (
    <div
      className="relative grid grid-cols-2 rounded-full bg-subtle p-0.5"
      role="radiogroup"
      aria-label="Language · ភាសា"
    >
      {/* sliding thumb (transform only) */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-surface shadow-xs transition-transform duration-large ease-[cubic-bezier(0.16,1,0.3,1)]",
          locale === "km" && "translate-x-full",
        )}
      />
      {(
        [
          ["en", "EN"],
          ["km", "ខ្មែរ"],
        ] as const
      ).map(([l, label]) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          lang={l}
          onClick={() => setLocale(l)}
          className={cn(
            "relative z-10 h-8 min-w-12 rounded-full px-3 transition-colors duration-micro outline-none focus-visible:shadow-focus",
            l === "km" ? "font-khmer text-km-label" : "text-label-m",
            locale === l ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** One collage piece: follows the pointer at depth `d` (px) and bobs on its own rhythm. */
function Piece({
  className,
  d,
  dur,
  delay = "0s",
  fy = "-10px",
  children,
}: {
  className: string
  d: number
  dur: string
  delay?: string
  fy?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("absolute", a.depth, className)} style={css({ "--d": d })}>
      <div className={a.float} style={css({ "--fdur": dur, "--fdelay": delay, "--fy": fy })}>
        {children}
      </div>
    </div>
  )
}

const REACTIONS = ["🙏", "💜", "😂", "🔥", "👏", "😍", "😮"]

function BrandPanel() {
  const { t, locale } = useLocale()
  const ref = useAuthMotion<HTMLElement>({ parallax: true })
  const km = locale === "km"
  return (
    <aside
      ref={ref}
      aria-label={t({ en: "About Zolie", km: "អំពី Zolie" })}
      className={cn(
        "relative isolate hidden w-[540px] shrink-0 flex-col overflow-hidden bg-[linear-gradient(160deg,#1c0a45_0%,#3b137a_45%,#7a1450_80%,#9a3412_100%)] p-11 text-white lg:flex xl:w-[540px]",
        a.panel,
      )}
    >
      {/* drifting aurora + lotus pattern (decorative) */}
      <div aria-hidden="true" className={a.aurora}>
        <span className={cn(a.blob, a.blobA)} />
        <span className={cn(a.blob, a.blobB)} />
        <span className={cn(a.blob, a.blobC)} />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-60"
        style={{ backgroundImage: lotusPattern("#ffffff", 0.06) }}
      />
      <div className="flex items-center justify-between">
        <Logo href="/" wordmarkClassName="text-white" />
        <span
          lang={locale}
          className="flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-label-m"
        >
          <span aria-hidden="true">🇰🇭</span> {t({ en: "Made for Cambodia", km: "បង្កើតសម្រាប់កម្ពុជា" })}
        </span>
      </div>

      {/* Collage of real UI pieces — moves with the pointer, each at its own depth */}
      <div aria-hidden="true" className="pointer-events-none relative mt-10 h-[440px] flex-1">
        <Piece className="top-0 left-[96px]" d={10} dur="7.5s">
          <div className="w-[290px] rotate-[4deg] overflow-hidden rounded-[20px] bg-white text-ink shadow-lg">
            <div className="flex items-center gap-2 p-3">
              <UserAvatar src={av("dara")} alt="" size={32} />
              <span className="min-w-0">
                <span className="block text-title-s">Dara Pich</span>
                <span className="block text-caption text-[#5a4f73]">Siem Reap · 2h</span>
              </span>
            </div>
            <span className="relative block h-[150px]">
              <Image src={photo("angkor-sunset")} alt="" fill sizes="290px" className="object-cover" />
            </span>
            <div className="flex items-center gap-3 px-3 py-2.5 text-label-s text-[#5a4f73]">
              <Heart className="size-4 fill-[#f43f6e] text-[#f43f6e]" />
              <MessageCircle className="size-4" />
              <span className="ml-auto text-[15px]">🙏💜🔥</span>
            </div>
          </div>
        </Piece>
        <Piece className="top-[34px] left-0 [@media(max-height:860px)]:hidden" d={22} dur="6.5s" delay="-2s" fy="-8px">
          <div className="flex gap-1.5 rounded-full bg-white p-2.5 shadow-lg">
            {["dara", "malis", "visal", "sophea"].map((u) => (
              <UserAvatar key={u} src={av(u)} alt="" size={48} ring="story" />
            ))}
          </div>
        </Piece>
        <Piece className="top-[196px] left-[252px]" d={28} dur="6s" delay="-1s" fy="-12px">
          <span className="flex items-center gap-2 rounded-full bg-[linear-gradient(90deg,#f43f6e,#a855f7)] px-4 py-2.5 text-label-l whitespace-nowrap shadow-lg">
            <Sparkles className="size-4" />
            <span lang={locale}>{t({ en: "It’s a match on Sneh", km: "ត្រូវគ្នានៅលើស្នេហ៍" })}</span>
          </span>
        </Piece>
        <Piece className="top-[248px] left-0" d={16} dur="8s" delay="-3s">
          <div className="flex -rotate-3 flex-col items-start gap-2 rounded-[22px] bg-white p-3 text-ink shadow-lg">
            <span lang="km" className="rounded-[16px] border border-line bg-white px-3.5 py-2 font-khmer text-km-body">
              ញ៉ាំបាយហើយឬនៅ? 😄
            </span>
            <span className="rounded-[16px] rounded-br-[6px] bg-brand px-3.5 py-2 text-body-m text-white">
              Nom banh chok? 🍜
            </span>
          </div>
        </Piece>
        <Piece
          className="top-[312px] right-[6px] w-[min(300px,calc(100%-150px))]"
          d={12}
          dur="7s"
          delay="-4s"
          fy="-9px"
        >
          <div className="flex rotate-2 items-center gap-3 rounded-[20px] bg-white p-3.5 text-ink shadow-lg">
            <span className="flex w-12 flex-col items-center rounded-[12px] bg-[#efe7ff] py-1.5 leading-none">
              <span className="text-[11px] font-bold tracking-[0.08em] text-brand">NOV</span>
              <span className="text-[22px] leading-7 font-extrabold">14</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-title-s">Water Festival Night Market</span>
              <span className="block text-caption text-[#5a4f73]">6:00 PM · Sisowath Quay</span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-label-s text-[#15803d]">
                <Check className="size-3" strokeWidth={3} />
                <span lang={locale}>{t({ en: "Going", km: "នឹងទៅ" })}</span>
              </span>
            </span>
            <ChevronRight className="size-5 text-[#5a4f73]" />
          </div>
        </Piece>
        <Piece
          className="top-[388px] left-[44px] [@media(max-height:860px)]:hidden"
          d={24}
          dur="6.8s"
          delay="-5s"
          fy="-7px"
        >
          <span className="flex gap-1 rounded-full bg-white px-3 py-1.5 text-[20px] shadow-lg">
            {REACTIONS.map((r, i) => (
              <span key={r} className={a.emoji} style={css({ "--i": i })}>
                {r}
              </span>
            ))}
          </span>
        </Piece>
      </div>

      <p lang={locale} className="mt-6 text-title-l text-white/85">
        <span lang="km" className="font-khmer">
          សួស្តី
        </span>{" "}
        — {t({ en: "welcome to Zolie", km: "សូមស្វាគមន៍មកកាន់ Zolie" })}
      </p>
      <p
        lang={locale}
        className={cn(
          "mt-3",
          km
            ? "font-khmer text-[28px] leading-[1.6] font-bold"
            : "text-[36px] leading-[44px] font-extrabold tracking-[-0.02em]",
        )}
      >
        {t({
          en: "Your feed, your friends and everything happening around Cambodia.",
          km: "ព័ត៌មាន មិត្តភក្តិ និងអ្វីៗដែលកំពុងកើតឡើងជុំវិញកម្ពុជា។",
        })}
      </p>
      {/* feature chips (no made-up numbers) */}
      <ul className="mt-5 flex flex-wrap gap-2.5 [@media(max-height:860px)]:hidden">
        {[
          { en: "Feed, Clips & stories", km: "ព័ត៌មាន ក្លីប និងរឿង" },
          { en: "Khmer & English", km: "ខ្មែរ និងអង់គ្លេស" },
          { en: "Sneh · 18+", km: "ស្នេហ៍ · ១៨+" },
        ].map((c) => (
          <li
            key={c.en}
            lang={locale}
            className="flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-body-m"
          >
            <Check className="size-3.5 text-[#ffdb8c]" strokeWidth={3} /> {t(c)}
          </li>
        ))}
      </ul>
    </aside>
  )
}

function MobileBrandHeader({ compact = false }: { compact?: boolean }) {
  const { t, locale } = useLocale()
  const ref = useAuthMotion<HTMLDivElement>()
  const imgs = ["angkor-sunset", "kuyteav", "kohrong-tree", "floating-village"]
  if (compact)
    return (
      <div className="relative isolate flex items-center justify-between overflow-hidden bg-[linear-gradient(160deg,#1c0a45_0%,#4c1d95_55%,#be185d_100%)] px-5 pt-4 pb-10 text-white lg:hidden">
        <Logo href="/" markClassName="size-8" wordmarkClassName="text-[24px] text-white" />
        <MobileLang />
      </div>
    )
  return (
    <div
      ref={ref}
      className={cn(
        // Phones: capped at ~190 px visible so the form's main button stays above the fold (667–844 px screens)
        "relative isolate overflow-hidden bg-[linear-gradient(160deg,#1c0a45_0%,#4c1d95_55%,#be185d_100%)] px-5 pt-4 pb-10 text-white lg:hidden",
        a.panel,
      )}
    >
      <div aria-hidden="true" className={a.aurora}>
        <span className={cn(a.blob, a.blobA)} />
        <span className={cn(a.blob, a.blobB)} />
      </div>
      <div className="flex items-center justify-between">
        <Logo href="/" markClassName="size-8" wordmarkClassName="text-[24px] text-white" />
        <MobileLang />
      </div>
      <div
        aria-hidden="true"
        className="relative mt-3 flex h-[80px] justify-center [@media(max-height:700px)]:h-[64px]"
      >
        {imgs.map((img, i) => (
          <div
            key={img}
            className={cn("-mx-2", a.float)}
            style={css({ "--fdur": `${5.5 + i * 0.7}s`, "--fdelay": `${-i * 1.3}s`, "--fy": i % 2 ? "-6px" : "-9px" })}
          >
            <span
              className={cn(
                "relative block h-[74px] w-[56px] overflow-hidden rounded-[12px] border-2 border-white shadow-lg [@media(max-height:700px)]:h-[58px] [@media(max-height:700px)]:w-[44px]",
                ["-rotate-6", "mt-2 rotate-3", "-rotate-2", "mt-1 rotate-6"][i],
              )}
            >
              <Image src={photo(img)} alt="" fill sizes="56px" className="object-cover" />
            </span>
          </div>
        ))}
        <span className="absolute bottom-0 left-2 flex rounded-full bg-white px-2 py-0.5 text-[13px] shadow-md">
          {REACTIONS.slice(0, 5).map((r, i) => (
            <span key={r} className={a.emoji} style={css({ "--i": i })}>
              {r}
            </span>
          ))}
        </span>
        <span className="absolute right-2 bottom-0 flex items-center gap-1 rounded-full bg-[linear-gradient(90deg,#f43f6e,#a855f7)] px-2.5 py-1 text-label-s shadow-md">
          <Sparkles className="size-3.5" />
          <span lang={locale}>{t({ en: "It’s a match", km: "ត្រូវគ្នាហើយ" })}</span>
        </span>
      </div>
      <p className="mt-2.5 text-title-s [@media(max-height:740px)]:hidden">
        <span lang="km" className="font-khmer">
          សួស្តី
        </span>{" "}
        — <MobileTagline />
      </p>
    </div>
  )
}

function MobileTagline() {
  const { t, locale } = useLocale()
  return (
    <span lang={locale}>
      {t({
        en: "your feed, friends and what’s on around Cambodia",
        km: "ព័ត៌មាន មិត្តភក្តិ និងអ្វីៗដែលកំពុងកើតឡើងជុំវិញកម្ពុជា",
      })}
    </span>
  )
}

function MobileLang() {
  const { locale, setLocale } = useLocale()
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "en" ? "km" : "en")}
      aria-label={locale === "en" ? "ភាសាខ្មែរ" : "English"}
      className="flex h-11 press items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-label-s outline-none focus-visible:shadow-focus"
    >
      <Globe className="size-3.5" /> {locale === "en" ? "ខ្មែរ" : "EN"}
    </button>
  )
}

/* ---------- reusable aside cards ---------- */

export function AsideCard({
  icon,
  title,
  children,
  tone = "soft",
  sheen,
}: {
  icon?: React.ReactNode
  title: Text
  children: React.ReactNode
  tone?: "soft" | "success"
  /** a slow highlight sweep, for the card we want people to notice */
  sheen?: boolean
}) {
  const { locale } = useLocale()
  const tx = useText()
  return (
    <section lang={locale} className={cn("rounded-[24px] border border-line bg-surface p-5", sheen && a.sheen)}>
      {icon && (
        <span
          className={cn(
            "mb-4 flex size-10 items-center justify-center rounded-[12px] [&_svg]:size-5",
            tone === "success" ? "bg-success-soft text-success" : "bg-brand-soft text-brand-text",
          )}
        >
          {icon}
        </span>
      )}
      <h2 className="text-title-m">{tx(title)}</h2>
      <div className="mt-2 text-body-s text-muted-foreground">{children}</div>
    </section>
  )
}

export function GradientAside({ title, items }: { title: Text; items: { icon?: React.ReactNode; text: Text }[] }) {
  const { locale } = useLocale()
  const tx = useText()
  return (
    <section lang={locale} className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
      <h2 className="text-title-m">{tx(title)}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((i) => (
          <li key={tx(i.text)} className="flex items-center gap-3 text-body-s">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-[9px] bg-white/20 [&_svg]:size-4">
              {i.icon ?? <Check strokeWidth={3} />}
            </span>
            {tx(i.text)}
          </li>
        ))}
      </ul>
    </section>
  )
}

const KM_DIGITS = "០១២៣៤៥៦៧៨៩"
const kmNum = (n: number) => String(n).replace(/\d/g, (d) => KM_DIGITS[Number(d)])

/** Sign-up progress. `total` is a prop so a step can be added (e.g. "People to follow") without touching this. */
export function StepBar({ step, total = 5, label }: { step: number; total?: number; label: Text }) {
  const { t, locale } = useLocale()
  const text = typeof label === "string" ? label : t(label)
  return (
    <div className="mb-5 [@media(max-height:700px)]:mb-3">
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label={`Step ${step} of ${total}`}
      >
        {Array.from({ length: total }, (_, k) => k + 1).map((i) => (
          <span key={i} className="relative h-1 flex-1 overflow-hidden rounded-full bg-subtle">
            {/* earlier steps are already full; the one just reached fills in */}
            {i <= step && (
              <span className={cn("absolute inset-0 rounded-full bg-primary", a.segFill, i === step && a.segNew)} />
            )}
          </span>
        ))}
      </div>
      {locale === "km" ? (
        <p lang="km" className="mt-4 font-khmer text-km-label text-muted-foreground">
          {text} · ជំហាន {kmNum(step)} នៃ {kmNum(total)}
        </p>
      ) : (
        <p className="mt-4 text-overline text-muted-foreground uppercase">
          {text} · Step {step} of {total}
        </p>
      )}
    </div>
  )
}
