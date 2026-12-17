import Link from "next/link"
import { ArrowLeft, Bell, Calendar, Heart, Search } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { CountBadge } from "@/components/shared/bits"

import { NAV_BADGES } from "./nav-config"

const iconLink =
  "relative flex size-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-subtle focus-visible:shadow-focus"

/** Phone top bar for Home (logo + quick links). */
export function MobileHomeHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between bg-background/90 px-4 backdrop-blur-md md:hidden">
      <Logo href="/home" markClassName="size-8" wordmarkClassName="text-[24px]" />
      <nav aria-label="Quick links" className="flex items-center">
        <Link href="/search" aria-label="Search" className={iconLink}>
          <Search className="size-6" strokeWidth={1.8} />
        </Link>
        <Link href="/events" aria-label="Events" className={iconLink}>
          <Calendar className="size-6" strokeWidth={1.8} />
        </Link>
        <Link href="/sneh" aria-label="Sneh" className={iconLink}>
          <Heart className="size-6" strokeWidth={1.8} />
        </Link>
        <Link href="/notifications" aria-label={`Notifications, ${NAV_BADGES.notifications} new`} className={iconLink}>
          <Bell className="size-6" strokeWidth={1.8} />
          <span className="absolute top-0.5 right-0">
            <CountBadge count={NAV_BADGES.notifications} className="h-[18px] min-w-[18px] px-1 text-[11px]" />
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
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[60px] items-center gap-1 bg-background/90 px-2 backdrop-blur-md md:hidden",
        !backHref && "px-4",
        className,
      )}
    >
      {backHref && (
        <Link href={backHref} aria-label="Back" className={iconLink}>
          <ArrowLeft className="size-6" />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-h3">{title}</h1>
      {actions && <div className="flex items-center">{actions}</div>}
    </header>
  )
}
