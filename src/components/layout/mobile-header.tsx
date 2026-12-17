"use client"

import Link from "next/link"
import { ArrowLeft, Bell, Calendar, HeartHandshake, Search } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { CountBadge } from "@/components/shared/bits"
import { useLocale } from "@/lib/i18n/locale"

import { useNavBadges } from "./use-nav-badges"

const iconLink =
  "relative flex size-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-subtle focus-visible:shadow-focus"

/** Phone top bar for Home (logo + quick links). */
export function MobileHomeHeader() {
  const badges = useNavBadges()
  const { t } = useLocale()
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-background/90 px-4 backdrop-blur-md md:hidden">
      <Logo href="/home" markClassName="size-8" wordmarkClassName="text-[24px]" />
      <nav aria-label={t({ en: "Quick links", km: "តំណរហ័ស" })} className="flex items-center">
        <Link href="/search" aria-label={t({ en: "Search", km: "ស្វែងរក" })} className={iconLink}>
          <Search className="size-6" strokeWidth={1.8} />
        </Link>
        <Link href="/events" aria-label={t({ en: "Events", km: "ព្រឹត្តិការណ៍" })} className={iconLink}>
          <Calendar className="size-6" strokeWidth={1.8} />
        </Link>
        <Link href="/sneh" aria-label={t({ en: "Sneh", km: "ស្នេហ៍" })} className={iconLink}>
          <HeartHandshake className="size-6" strokeWidth={1.8} />
        </Link>
        <Link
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
  title: React.ReactNode
  backHref?: string
  actions?: React.ReactNode
  className?: string
}) {
  const { t } = useLocale()
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[60px] items-center gap-1 bg-background/90 px-2 backdrop-blur-md md:hidden",
        !backHref && "px-4",
        className,
      )}
    >
      {backHref && (
        <Link href={backHref} aria-label={t({ en: "Back", km: "ថយក្រោយ" })} className={iconLink}>
          <ArrowLeft className="size-6" />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-h3">{title}</h1>
      {actions && <div className="flex items-center">{actions}</div>}
    </header>
  )
}
