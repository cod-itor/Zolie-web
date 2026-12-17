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

const photo = (name: string) => `/images/photos/${name}.webp`
const av = (name: string) => `/images/avatars/${name}.webp`
type Text = string | Copy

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
}: {
  children: React.ReactNode
  aside?: React.ReactNode
  topPrompt: Text
  topLink: { label: Text; href: string }
}) {
  const { t } = useLocale()
  const session = useSession()
  const tx = (v: Text) => (typeof v === "string" ? v : t(v))
  // Mid sign-up (or already signed in): offer "Not you? Log out" instead of "Log in"
  const signedIn = !!session.account
  return (
    <div className="flex min-h-dvh bg-background">
      <BrandPanel />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileBrandHeader />
        <header className="hidden h-[84px] items-center gap-4 px-9 lg:flex">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full text-label-l font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
          >
            <ArrowLeft className="size-5" /> {t({ en: "Back to zolie.app", km: "ត្រឡប់ទៅ zolie.app" })}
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
                  className="flex h-9 items-center rounded-full bg-brand-soft px-3.5 text-label-m text-on-soft outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus"
                >
                  {t({ en: "Not you? Log out", km: "មិនមែនអ្នក? ចាកចេញ" })}
                </button>
              </>
            ) : (
              <>
                <span className="text-body-l text-muted-foreground">{tx(topPrompt)}</span>
                <Link
                  href={topLink.href}
                  className="flex h-9 items-center rounded-full bg-brand-soft px-3.5 text-label-m text-on-soft outline-none hover:bg-brand-soft-hover focus-visible:shadow-focus"
                >
                  {tx(topLink.label)}
                </Link>
              </>
            )}
          </div>
        </header>
        <main className="flex flex-1 items-start justify-center gap-7 px-0 pb-6 lg:items-center lg:px-9">
          <div className="relative z-10 -mt-6 w-full rounded-t-[28px] bg-background px-5 pt-7 pb-6 sm:mx-auto sm:mt-6 sm:max-w-[480px] sm:rounded-[32px] sm:border sm:border-line sm:bg-surface sm:p-10 sm:shadow-lg lg:mt-0">
            {children}
          </div>
          {aside && <div className="hidden w-[300px] shrink-0 flex-col gap-4 min-[1360px]:flex">{aside}</div>}
        </main>
        <footer className="flex flex-col items-center gap-2 px-9 pb-6 text-body-s text-muted-foreground sm:flex-row sm:justify-between">
          <nav aria-label="Legal" className="flex gap-5">
            {["Help", "Privacy", "Terms", "Safety"].map((l) => (
              <Link
                key={l}
                href="/settings/help"
                className="inline-flex min-h-6 items-center hover:text-foreground hover:underline"
              >
                {l}
              </Link>
            ))}
          </nav>
          <p className="hidden items-center gap-1.5 sm:flex">
            <ShieldCheck className="size-4" /> Protected with email codes · © 2026 Zolie
          </p>
        </footer>
      </div>
    </div>
  )
}

function LangToggle() {
  const { locale, setLocale } = useLocale()
  return (
    <div className="flex items-center gap-1 rounded-full bg-subtle p-0.5" role="radiogroup" aria-label="Language">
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
            "h-8 rounded-full px-3 transition-colors duration-micro outline-none focus-visible:shadow-focus",
            l === "km" ? "font-khmer text-km-label" : "text-label-m",
            locale === l ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function BrandPanel() {
  return (
    <aside
      aria-label="About Zolie"
      className="relative isolate hidden w-[540px] shrink-0 flex-col overflow-hidden bg-[linear-gradient(160deg,#1c0a45_0%,#4c1d95_42%,#be185d_78%,#f97316_100%)] p-11 text-white lg:flex xl:w-[540px]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-60"
        style={{ backgroundImage: lotusPattern("#ffffff", 0.06) }}
      />
      <div className="flex items-center justify-between">
        <Logo href="/" wordmarkClassName="text-white" />
        <span className="flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-label-m backdrop-blur-md">
          <span aria-hidden="true">🇰🇭</span> Made for Cambodia
        </span>
      </div>

      {/* Collage of real UI pieces */}
      <div aria-hidden="true" className="pointer-events-none relative mt-10 h-[440px] flex-1">
        <div className="absolute top-0 left-[96px] w-[290px] rotate-[4deg] overflow-hidden rounded-[20px] bg-white text-ink shadow-lg">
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
            <span className="flex items-center gap-1">
              <Heart className="size-4 fill-[#f43f6e] text-[#f43f6e]" /> 1.2K
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle className="size-4" /> 86
            </span>
          </div>
        </div>
        <div className="absolute top-[34px] left-0 flex gap-1.5 rounded-full bg-white p-2.5 shadow-lg [@media(max-height:860px)]:hidden">
          {["dara", "malis", "visal", "sophea"].map((u) => (
            <UserAvatar key={u} src={av(u)} alt="" size={48} ring="story" />
          ))}
        </div>
        <span className="absolute top-[196px] left-[252px] flex items-center gap-2 rounded-full bg-[linear-gradient(90deg,#f43f6e,#a855f7)] px-4 py-2.5 text-label-l shadow-lg">
          <Sparkles className="size-4" /> It’s a match on Sneh
        </span>
        <div className="absolute top-[248px] left-0 flex -rotate-3 flex-col items-start gap-2 rounded-[22px] bg-white p-3 text-ink shadow-lg">
          <span lang="km" className="rounded-[16px] border border-line bg-white px-3.5 py-2 font-khmer text-km-body">
            ញ៉ាំបាយហើយឬនៅ? 😄
          </span>
          <span className="rounded-[16px] rounded-br-[6px] bg-brand px-3.5 py-2 text-body-m text-white">
            Nom banh chok? 🍜
          </span>
        </div>
        <div className="absolute top-[312px] right-[6px] flex w-[min(300px,calc(100%-150px))] rotate-2 items-center gap-3 rounded-[20px] bg-white p-3.5 text-ink shadow-lg">
          <span className="flex w-12 flex-col items-center rounded-[12px] bg-[#efe7ff] py-1.5 leading-none">
            <span className="text-[11px] font-bold tracking-[0.08em] text-brand">NOV</span>
            <span className="text-[22px] leading-7 font-extrabold">14</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-s">Water Festival Night Market</span>
            <span className="block text-caption text-[#5a4f73]">6:00 PM · Sisowath Quay</span>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-label-s text-[#15803d]">
              <Check className="size-3" strokeWidth={3} /> Going
            </span>
          </span>
          <ChevronRight className="size-5 text-[#5a4f73]" />
        </div>
        <span className="absolute top-[388px] left-[44px] flex gap-1 rounded-full bg-white px-3 py-1.5 text-[20px] shadow-lg [@media(max-height:860px)]:hidden">
          🙏💜😂🔥👏😍😮
        </span>
      </div>

      <p className="mt-6 text-title-l text-white/85">
        <span lang="km" className="font-khmer">
          សួស្តី
        </span>{" "}
        — welcome to Zolie
      </p>
      <p className="mt-3 text-[36px] leading-[44px] font-extrabold tracking-[-0.02em]">
        Your feed, your friends and everything happening around Cambodia.
      </p>
      <ul className="mt-5 flex gap-2.5 [@media(max-height:860px)]:hidden">
        {[
          ["120K+", "people"],
          ["25", "provinces"],
          ["7", "reactions"],
        ].map(([n, l]) => (
          <li
            key={l}
            className="flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 text-body-m backdrop-blur-md"
          >
            <strong className="font-bold">{n}</strong> <span className="text-white/75">{l}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

function MobileBrandHeader() {
  const imgs = ["angkor-sunset", "kuyteav", "kohrong-tree", "floating-village"]
  return (
    <div className="relative isolate overflow-hidden bg-[linear-gradient(160deg,#1c0a45_0%,#4c1d95_55%,#be185d_100%)] px-5 pt-4 pb-12 text-white lg:hidden">
      <div className="flex items-center justify-between">
        <Logo href="/" markClassName="size-8" wordmarkClassName="text-[24px] text-white" />
        <MobileLang />
      </div>
      <div aria-hidden="true" className="relative mt-4 flex h-[150px] justify-center">
        {imgs.map((img, i) => (
          <span
            key={img}
            className={cn(
              "relative -mx-2 block h-[136px] w-[100px] overflow-hidden rounded-[18px] border-[3px] border-white shadow-lg",
              ["-rotate-6", "mt-2 rotate-3", "-rotate-2", "mt-1 rotate-6"][i],
            )}
          >
            <Image src={photo(img)} alt="" fill sizes="100px" className="object-cover" />
          </span>
        ))}
        <span className="absolute bottom-0 left-2 rounded-full bg-white px-2.5 py-1 text-[16px] shadow-md">
          🙏💜😂🔥😍
        </span>
        <span className="absolute right-2 bottom-1 flex items-center gap-1 rounded-full bg-[linear-gradient(90deg,#f43f6e,#a855f7)] px-3 py-1.5 text-label-s shadow-md">
          <Sparkles className="size-3.5" /> It’s a match
        </span>
      </div>
      <p className="mt-4 text-title-m">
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
      className="flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-label-s outline-none focus-visible:shadow-focus"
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
}: {
  icon?: React.ReactNode
  title: string
  children: React.ReactNode
  tone?: "soft" | "success"
}) {
  return (
    <section className="rounded-[24px] border border-line bg-surface p-5">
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
      <h2 className="text-title-m">{title}</h2>
      <div className="mt-2 text-body-s text-muted-foreground">{children}</div>
    </section>
  )
}

export function GradientAside({ title, items }: { title: string; items: { icon?: React.ReactNode; text: string }[] }) {
  return (
    <section className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
      <h2 className="text-title-m">{title}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((i) => (
          <li key={i.text} className="flex items-center gap-3 text-body-s">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-[9px] bg-white/20 [&_svg]:size-4">
              {i.icon ?? <Check strokeWidth={3} />}
            </span>
            {i.text}
          </li>
        ))}
      </ul>
    </section>
  )
}

const SETUP = [
  { title: "Account", sub: "Email and password, or Google" },
  { title: "Your profile", sub: "Username, name, birthday" },
  { title: "Verify email", sub: "6-digit code · optional" },
  { title: "Interests", sub: "Pick 3 or more" },
]

export function SetupSteps({ current }: { current: number }) {
  return (
    <section className="rounded-[24px] border border-line bg-surface p-5">
      <h2 className="text-title-m">Your setup</h2>
      <ol className="mt-3 flex flex-col gap-3">
        {SETUP.map((s, i) => {
          const done = i < current
          const now = i === current
          return (
            <li key={s.title} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-label-s",
                  done && "bg-primary text-white",
                  now && "border-[1.5px] border-primary text-brand-text",
                  !done && !now && "bg-subtle text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className="flex-1">
                <span className="block text-title-s">{s.title}</span>
                <span className="block text-caption text-faint">{s.sub}</span>
              </span>
              {now && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-label-s text-on-soft">Now</span>}
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-caption text-faint">About 1 minute in total</p>
    </section>
  )
}

const KM_DIGITS = "០១២៣៤៥៦៧៨៩"
const kmNum = (n: number) => String(n).replace(/\d/g, (d) => KM_DIGITS[Number(d)])

export function StepBar({ step, label }: { step: number; label: Text }) {
  const { t, locale } = useLocale()
  const text = typeof label === "string" ? label : t(label)
  return (
    <div className="mb-5">
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={step}
        aria-label={`Step ${step} of 4`}
      >
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-large",
              i <= step ? "bg-primary" : "bg-subtle",
            )}
          />
        ))}
      </div>
      {locale === "km" ? (
        <p lang="km" className="mt-4 font-khmer text-km-label text-muted-foreground">
          {text} · ជំហាន {kmNum(step)} នៃ ៤
        </p>
      ) : (
        <p className="mt-4 text-overline text-muted-foreground uppercase">
          {text} · Step {step} of 4
        </p>
      )}
    </div>
  )
}
