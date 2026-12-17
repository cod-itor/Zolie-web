"use client"

import Link from "next/link"
import { CalendarDays, Heart, House, Play, Search } from "lucide-react"

import { Logo, LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/lib/i18n/locale"

const ITEMS = [
  { label: "Home", href: "/guest", icon: House },
  { label: "Clips", href: "/clips", icon: Play },
  { label: "Sneh", href: "/sneh", icon: Heart },
  { label: "Search", href: "/search", icon: Search },
  { label: "Events", href: "/events", icon: CalendarDays },
]

/** Sidebar for people who aren't signed in (Figma: Guest browsing). Only Home is open; the rest asks them to join. */
export function GuestSidebar() {
  return (
    <aside
      aria-label="Main"
      className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface px-3 pt-6 pb-5 md:flex md:w-[76px] md:items-center xl:w-[256px] xl:items-stretch xl:px-4"
    >
      <Logo className="hidden xl:inline-flex" href="/" />
      <Link href="/" aria-label="Zolie" className="rounded-md xl:hidden">
        <LogoMark className="size-10" />
      </Link>
      <nav className="mt-6 flex flex-col gap-1">
        {ITEMS.map((item, i) => {
          const active = i === 0
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={
                "flex h-12 items-center gap-3.5 rounded-md px-3.5 transition-colors outline-none focus-visible:shadow-focus md:w-12 md:justify-center md:px-0 xl:w-auto xl:justify-start xl:px-3.5 " +
                (active ? "bg-brand-soft text-on-soft" : "text-foreground hover:bg-subtle")
              }
            >
              <item.icon className="size-6 shrink-0" strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
              <span className={"hidden xl:block " + (active ? "text-title-l" : "text-title-m")}>{item.label}</span>
            </Link>
          )
        })}
      </nav>
      <div className="flex-1" />
      <div className="hidden flex-col gap-2 xl:flex">
        <Button size="lg" asChild>
          <Link href="/signup">Create account</Link>
        </Button>
        <Button size="lg" variant="ghost" asChild>
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    </aside>
  )
}

export function GuestMobileHeader() {
  const { t } = useLocale()
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/90 px-4 backdrop-blur-md md:hidden">
      <Logo href="/" markClassName="size-8" wordmarkClassName="text-[24px]" />
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/login">{t({ en: "Log in", km: "ចូល" })}</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href="/signup">{t({ en: "Sign up", km: "ចុះឈ្មោះ" })}</Link>
        </Button>
      </div>
    </header>
  )
}

/** "New to Zolie?" card at the top of the right rail */
export function JoinCard() {
  return (
    <section className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
      <h2 className="text-title-l">New to Zolie?</h2>
      <p className="mt-1 text-body-s text-white/85">Sign up to react, comment, follow and chat.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="white" asChild>
          <Link href="/signup">Sign up</Link>
        </Button>
        <Button variant="glass" asChild>
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    </section>
  )
}
