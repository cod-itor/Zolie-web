"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeft, ChartNoAxesColumn, Flag, Settings, ShieldCheck, Users } from "lucide-react"

import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

const ITEMS = [
  { label: "Report queue", href: "/admin/reports", icon: Flag, badge: true },
  { label: "Accounts", href: "/admin/accounts", icon: Users },
  { label: "Actions log", href: "/admin/actions", icon: ShieldCheck },
  { label: "Overview", href: null, icon: ChartNoAxesColumn },
  { label: "Settings", href: null, icon: Settings },
] as const

function Brand() {
  return (
    <Link
      href="/admin/reports"
      className="flex items-center gap-3 rounded-[12px] outline-none focus-visible:shadow-focus"
    >
      <LogoMark className="size-9" title="" />
      <span className="leading-tight">
        <span className="block text-title-m text-white">Zolie</span>
        <span className="block text-caption text-white/60">Trust & Safety</span>
      </span>
    </Link>
  )
}

/** Dark sidebar for moderators (Figma: Admin · Report queue). Phones get a top bar with scrollable tabs. */
export function AdminNav({ pendingCount, pathname }: { pendingCount: number; pathname: string }) {
  const links = ITEMS.map((item) => {
    const active = !!item.href && pathname.startsWith(item.href)
    const inner = (
      <>
        <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
        <span className="flex-1">{item.label}</span>
        {"badge" in item && pendingCount > 0 && (
          <span className="rounded-full bg-[#dc2626] px-2 py-0.5 text-label-s text-white tabular-nums">
            {pendingCount}
          </span>
        )}
        {!item.href && (
          <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]/3 font-semibold text-white/60 uppercase">
            Soon
          </span>
        )}
      </>
    )
    const cls = cn(
      "flex h-10 shrink-0 items-center gap-3 rounded-[12px] px-3 text-label-l whitespace-nowrap transition-colors outline-none focus-visible:shadow-focus",
      active ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/6 hover:text-white",
    )
    return item.href ? (
      <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={cls}>
        {inner}
      </Link>
    ) : (
      <span
        key={item.label}
        aria-disabled="true"
        className={cn(cls, "cursor-not-allowed opacity-60 hover:bg-transparent hover:text-white/75")}
      >
        {inner}
      </span>
    )
  })

  return (
    <>
      {/* ≥1024px */}
      <aside
        aria-label="Trust & Safety"
        className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col border-r border-white/8 bg-ink-raised px-3 pt-6 pb-5 lg:flex"
      >
        <div className="px-2">
          <Brand />
        </div>
        <nav className="mt-7 flex flex-col gap-1">{links}</nav>
        <div className="flex-1" />
        <div className="mx-2 rounded-[14px] bg-white/6 p-3">
          <p className="text-label-m text-white">@mod.sokha</p>
          <p className="text-caption text-white/60">Moderator · Phnom Penh team</p>
        </div>
        <Link
          href="/home"
          className="mt-2 flex h-10 items-center gap-2 rounded-[12px] px-3 text-label-m text-white/75 outline-none hover:bg-white/6 hover:text-white focus-visible:shadow-focus"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to Zolie
        </Link>
      </aside>

      {/* Phones & tablets */}
      <header className="sticky top-0 z-30 bg-ink-raised lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Brand />
          <Link href="/home" className="rounded-full px-3 py-1.5 text-label-m text-white/80 hover:bg-white/10">
            Back to Zolie
          </Link>
        </div>
        <nav aria-label="Trust & Safety" className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2">
          {links}
        </nav>
      </header>
    </>
  )
}

export function AdminNavAuto({ pendingCount }: { pendingCount: number }) {
  return <AdminNav pendingCount={pendingCount} pathname={usePathname()} />
}
