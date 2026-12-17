"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { House, MessageSquareText, Plus, SquarePlay, User } from "lucide-react"
import { cn } from "@/lib/utils"

import { CountBadge } from "@/components/shared/bits"
import { me } from "@/mocks/users"

import { CreateMenu } from "./create-menu"
import { NAV_BADGES } from "./nav-config"

const ITEMS = [
  { label: "Home", href: "/home", icon: House },
  { label: "Clips", href: "/clips", icon: SquarePlay },
  { label: "Messages", href: "/messages", icon: MessageSquareText, badge: NAV_BADGES.messages },
  { label: "Profile", href: `/u/${me.username}`, icon: User },
]

/** Routes that are full-screen on phones (no bottom bar). */
const HIDE_ON = [
  /^\/messages\/.+/,
  /^\/create/,
  /^\/clips\/upload/,
  /^\/events\/.+/,
  /^\/sneh\/setup/,
  /^\/settings\/.+/,
  /^\/report/,
]

/** Floating bottom navigation for phones (Figma: Home · Mobile). */
export function MobileNav({ pathname }: { pathname: string }) {
  if (HIDE_ON.some((r) => r.test(pathname))) return null
  const left = ITEMS.slice(0, 2)
  const right = ITEMS.slice(2)
  const item = (it: (typeof ITEMS)[number]) => {
    const active = pathname === it.href || pathname.startsWith(`${it.href}/`)
    return (
      <Link
        key={it.href}
        href={it.href}
        aria-label={it.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-12 items-center justify-center gap-2 rounded-full transition-colors outline-none focus-visible:shadow-focus",
          active ? "bg-brand-soft px-4 text-on-soft" : "w-12 text-foreground",
        )}
      >
        <it.icon className="size-6" strokeWidth={active ? 2.1 : 1.8} />
        {active && <span className="text-label-l">{it.label}</span>}
        {it.badge ? (
          <span className="absolute top-0.5 right-0.5">
            <CountBadge count={it.badge} className="h-[18px] min-w-[18px] px-1 text-[11px]" />
          </span>
        ) : null}
      </Link>
    )
  }
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex h-16 items-center justify-between rounded-full border border-line bg-surface/95 px-2.5 shadow-lg backdrop-blur-md md:hidden"
    >
      {left.map(item)}
      <CreateMenu>
        <button
          type="button"
          aria-label="Create"
          className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand outline-none focus-visible:shadow-focus"
        >
          <Plus className="size-6" />
        </button>
      </CreateMenu>
      {right.map(item)}
    </nav>
  )
}

export function MobileNavAuto() {
  return <MobileNav pathname={usePathname()} />
}
