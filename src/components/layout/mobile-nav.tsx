"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Compass, House, LogIn, MessageSquareText, Plus, Search, SquarePlay, User, UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"

import { CountBadge } from "@/components/shared/bits"
import { useSession } from "@/lib/auth/session"
import { useAuthHint, useHintUsername } from "@/lib/auth/session-hint"
import { useLocale } from "@/lib/i18n/locale"

import { CreateMenu } from "./create-menu"
import { useNavBadges } from "./use-nav-badges"

/** Tab navigations skip shared-element morphs (see route-fade.tsx) */
const TAB = ["tab"]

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
  const { status, me } = useSession()
  const { t } = useLocale()
  const badges = useNavBadges()
  const hint = useAuthHint()
  if (HIDE_ON.some((r) => r.test(pathname))) return null
  // Restoring the session: a known guest gets the guest bar at once; everyone else the member bar
  if (status === "signed-out" || (status === "loading" && hint === false)) return <GuestMobileNav pathname={pathname} />
  if (status === "loading") return <MobileNavRestoring pathname={pathname} />
  if (status !== "ready" || !me) return null
  const ITEMS = memberItems(t, `/u/${me.username}`, badges.messages)
  const left = ITEMS.slice(0, 2)
  const right = ITEMS.slice(2)
  const item = (it: (typeof ITEMS)[number]) => {
    const active = pathname === it.href || pathname.startsWith(`${it.href}/`)
    return (
      <Link
        transitionTypes={TAB}
        key={it.href}
        href={it.href}
        aria-label={it.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-12 press items-center justify-center gap-2 rounded-full transition-[background-color,padding] duration-standard ease-enter outline-none focus-visible:shadow-focus",
          active ? "bg-brand-soft px-4 text-on-soft" : "w-12 text-foreground",
        )}
      >
        <it.icon className="size-6" strokeWidth={active ? 2.1 : 1.8} />
        {active && <span className="animate-fade-in text-label-l">{it.label}</span>}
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
          aria-label={t({ en: "Create", km: "បង្កើត" })}
          className="flex size-12 press items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand outline-none focus-visible:shadow-focus"
        >
          <Plus className="size-6" />
        </button>
      </CreateMenu>
      {right.map(item)}
    </nav>
  )
}

type T = ReturnType<typeof useLocale>["t"]
const memberItems = (t: T, profileHref: string, messages: number) => [
  { label: t({ en: "Home", km: "ទំព័រដើម" }), href: "/home", icon: House, badge: 0 },
  { label: t({ en: "Clips", km: "ក្លីប" }), href: "/clips", icon: SquarePlay, badge: 0 },
  { label: t({ en: "Messages", km: "សារ" }), href: "/messages", icon: MessageSquareText, badge: messages },
  { label: t({ en: "Profile", km: "ប្រវត្តិរូប" }), href: profileHref, icon: User, badge: 0 },
]

/**
 * The member bar while the session is restoring: same look and positions as the real bar (so nothing
 * moves when it becomes interactive), links to the known sections, Create waits for the session.
 */
function MobileNavRestoring({ pathname }: { pathname: string }) {
  const { t } = useLocale()
  const lastUsername = useHintUsername()
  // Profile: the last signed-in profile when known; otherwise a placeholder until the session is back
  const items = memberItems(t, lastUsername ? `/u/${lastUsername}` : "/u", 0)
  const cell = (it: (typeof items)[number]) => {
    const active = it.href !== "/u" && (pathname === it.href || pathname.startsWith(`${it.href}/`))
    const cls = cn(
      "relative flex h-12 items-center justify-center gap-2 rounded-full",
      active ? "bg-brand-soft px-4 text-on-soft" : "w-12 text-foreground",
    )
    const inner = (
      <>
        <it.icon className="size-6" strokeWidth={active ? 2.1 : 1.8} />
        {active && <span className="text-label-l">{it.label}</span>}
      </>
    )
    return it.href === "/u" ? (
      <span key={it.href} aria-hidden="true" className={cls}>
        {inner}
      </span>
    ) : (
      <Link transitionTypes={TAB} key={it.href} href={it.href} aria-label={it.label} className={cls}>
        {inner}
      </Link>
    )
  }
  return (
    <nav
      aria-label="Main"
      aria-busy="true"
      className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex h-16 items-center justify-between rounded-full border border-line bg-surface/95 px-2.5 shadow-lg backdrop-blur-md md:hidden"
    >
      {items.slice(0, 2).map(cell)}
      <span
        aria-hidden="true"
        className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand"
      >
        <Plus className="size-6" />
      </span>
      {items.slice(2).map(cell)}
    </nav>
  )
}

/** Phones, signed out: Explore, Clips, Join, Search, Log in — Clips in slot 2 like the member bar (Events: Explore page + Search chips) */
export function GuestMobileNav({ pathname }: { pathname: string }) {
  const { t } = useLocale()
  const items = [
    { label: t({ en: "Explore", km: "រុករក" }), href: "/guest", icon: Compass },
    { label: t({ en: "Clips", km: "ក្លីប" }), href: "/clips", icon: SquarePlay },
    { label: t({ en: "Search", km: "ស្វែងរក" }), href: "/search", icon: Search },
    { label: t({ en: "Log in", km: "ចូល" }), href: `/login?next=${encodeURIComponent(pathname)}`, icon: LogIn },
  ]
  const link = (it: (typeof items)[number]) => {
    const active = pathname === it.href || pathname.startsWith(`${it.href}/`)
    return (
      <Link
        transitionTypes={TAB}
        key={it.href}
        href={it.href}
        aria-label={it.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-12 press items-center justify-center gap-2 rounded-full transition-[background-color,padding] duration-standard ease-enter outline-none focus-visible:shadow-focus",
          active ? "bg-brand-soft px-4 text-on-soft" : "w-12 text-foreground",
        )}
      >
        <it.icon className="size-6" strokeWidth={active ? 2.1 : 1.8} />
        {active && <span className="animate-fade-in text-label-l">{it.label}</span>}
      </Link>
    )
  }
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex h-16 items-center justify-between rounded-full border border-line bg-surface/95 px-2.5 shadow-lg backdrop-blur-md md:hidden"
    >
      {items.slice(0, 2).map(link)}
      <Link
        transitionTypes={TAB}
        href="/signup"
        aria-label={t({ en: "Join Zolie", km: "ចូលរួម Zolie" })}
        className="flex size-12 press items-center justify-center rounded-full bg-primary text-primary-foreground shadow-brand outline-none focus-visible:shadow-focus"
      >
        <UserPlus className="size-6" />
      </Link>
      {items.slice(2).map(link)}
    </nav>
  )
}

export function MobileNavAuto() {
  return <MobileNav pathname={usePathname()} />
}
