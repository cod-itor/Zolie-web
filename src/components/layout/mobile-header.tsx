"use client"

import Link from "next/link"
import { ArrowLeft, Bell, HeartHandshake, Search } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { CountBadge } from "@/components/shared/bits"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"

import { useNavBadges } from "./use-nav-badges"

const isCopy = (v: unknown): v is Copy => !!v && typeof v === "object" && !("$$typeof" in v) && "en" in v && "km" in v

/** Tab navigations skip shared-element morphs (see route-fade.tsx) */
const TAB = ["tab"]

const iconLink =
  "relative flex size-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-subtle focus-visible:shadow-focus"

/** Phone top bar for Home (logo + quick links). */
export function MobileHomeHeader() {
  const badges = useNavBadges()
  const me = useMaybeMe()
  const { t } = useLocale()
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-background/90 px-4 backdrop-blur-md md:hidden">
      <Logo href="/home" markClassName="size-8" wordmarkClassName="text-[24px]" />
      <nav aria-label={t({ en: "Quick links", km: "តំណរហ័ស" })} className="flex items-center">
        <Link transitionTypes={TAB} href="/search" aria-label={t({ en: "Search", km: "ស្វែងរក" })} className={iconLink}>
          <Search className="size-6" strokeWidth={1.8} />
        </Link>
        {/* Max 3 icons: Sneh only once it's set up (Events: Create menu "Host an event" + Explore chips) */}
        {me?.dating?.status && me.ageGroup !== "teen" && (
          <Link transitionTypes={TAB} href="/sneh" aria-label={t({ en: "Sneh", km: "ស្នេហ៍" })} className={iconLink}>
            <HeartHandshake className="size-6" strokeWidth={1.8} />
          </Link>
        )}
        <Link
          transitionTypes={TAB}
          href="/notifications"
          aria-label={
            badges.notifications
              ? t({
                  en: `Notifications, ${badges.notifications} new`,
                  km: `ការជូនដំណឹង ថ្មី ${badges.notifications}`,
                })
              : t({ en: "Notifications", km: "ការជូនដំណឹង" })
          }
          className={iconLink}
        >
          <Bell className="size-6" strokeWidth={1.8} />
          <span className="absolute top-0.5 right-0">
            <CountBadge count={badges.notifications} className="h-[18px] min-w-[18px] animate-pop px-1 text-[11px]" />
          </span>
        </Link>
      </nav>
    </header>
  )
}

/** Generic phone header: back arrow + title + optional actions. */
export function MobileHeader({
  title,
  backHref,
  actions,
  className,
}: {
  /** Text, a node, or `{ en, km }` (server pages can pass the copy object; it's translated here) */
  title: React.ReactNode | Copy
  backHref?: string
  actions?: React.ReactNode
  className?: string
}) {
  const { t } = useLocale()
  const heading = isCopy(title) ? t(title) : title
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[60px] items-center gap-1 bg-background/90 px-2 backdrop-blur-md md:hidden",
        !backHref && "px-4",
        className,
      )}
    >
      {backHref && (
        <Link transitionTypes={TAB} href={backHref} aria-label={t({ en: "Back", km: "ថយក្រោយ" })} className={iconLink}>
          <ArrowLeft className="size-6" />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-h3">{heading}</h1>
      {actions && <div className="flex items-center">{actions}</div>}
    </header>
  )
}
