"use client"

/**
 * Trust & Safety shell. Only useSession().isAdmin sees it; everyone else gets a 403 screen
 * (the backend enforces it too: /admin/* answers 403 FORBIDDEN for non-admins).
 */
import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowLeft, Flag, ShieldX } from "lucide-react"

import { LogoMark } from "@/components/brand/logo"
import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { useReportQueue } from "./report-queue"

export function AdminShell({ children }: { children: React.ReactNode }) {
  const session = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const { status } = session

  useEffect(() => {
    if (status === "signed-out") router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (status === "needs-profile") router.replace("/signup/profile")
  }, [status, pathname, router])

  if (status === "error") {
    return (
      <div className="mx-auto max-w-md px-4 pt-24">
        <InlineError error={session.error} onRetry={session.retry} />
      </div>
    )
  }
  if (status !== "ready" && status !== "suspended") {
    return (
      <div className="min-h-dvh bg-canvas lg:flex" aria-busy="true">
        <div className="hidden h-dvh w-[240px] shrink-0 bg-ink-raised lg:block" />
        <div className="flex-1 px-4 pt-7 md:px-8">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="mt-6 h-[420px] rounded-[20px]" />
        </div>
      </div>
    )
  }
  if (!session.isAdmin || status === "suspended") return <Forbidden />

  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-full bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AdminNav pathname={pathname} />
      <div id="admin-main" className="min-w-0 flex-1">
        {children}
      </div>
    </div>
  )
}

/** 403 for signed-in people who aren’t admins. */
export function Forbidden() {
  const { t, locale } = useLocale()
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md animate-scale-in rounded-[28px] border border-line bg-surface p-8 text-center shadow-lg">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldX className="size-8" />
        </span>
        <p className="mt-5 text-overline text-faint uppercase">403</p>
        <h1 lang={locale} className="mt-1 text-h2">
          {t({ en: "This area is for the Trust & Safety team", km: "ផ្នែកនេះសម្រាប់ក្រុមសុវត្ថិភាព" })}
        </h1>
        <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
          {t({
            en: "Your account doesn’t have admin access. If you think it should, ask a Zolie admin.",
            km: "គណនីរបស់អ្នកមិនមានសិទ្ធិអ្នកគ្រប់គ្រងទេ។ សូមសួរអ្នកគ្រប់គ្រង Zolie ។",
          })}
        </p>
        <Button asChild className="mt-6" lang={locale}>
          <Link href="/home">{t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}</Link>
        </Button>
      </div>
    </main>
  )
}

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

/** Dark sidebar (≥1024px) / top bar (phones, tablets). Only screens with endpoints are listed. */
export function AdminNav({ pathname }: { pathname: string }) {
  const { t, locale } = useLocale()
  const { me } = useSession()
  // Same cache as the queue’s “open” tab: the badge is what’s loaded (+ when more pages exist)
  const open = useReportQueue("open")
  const count = open.items.length
  const active = pathname.startsWith("/admin/reports")
  const cls = cn(
    "flex h-10 shrink-0 items-center gap-3 rounded-[12px] px-3 text-label-l whitespace-nowrap transition-colors duration-micro outline-none focus-visible:shadow-focus",
    active ? "bg-white/12 text-white" : "text-white/75 hover:bg-white/6 hover:text-white",
  )
  const link = (
    <Link href="/admin/reports" aria-current={active ? "page" : undefined} className={cls} lang={locale}>
      <Flag className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="flex-1">{t({ en: "Report queue", km: "ជួររបាយការណ៍" })}</span>
      {count > 0 && (
        <span
          key={count}
          className="animate-pop rounded-full bg-[#dc2626] px-2 py-0.5 text-label-s text-white tabular-nums"
        >
          {count}
          {open.hasMore ? "+" : ""}
        </span>
      )}
    </Link>
  )
  return (
    <>
      <aside
        aria-label="Trust & Safety"
        className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col border-r border-white/8 bg-ink-raised px-3 pt-6 pb-5 lg:flex"
      >
        <div className="px-2">
          <Brand />
        </div>
        <nav className="mt-7 flex flex-col gap-1">{link}</nav>
        <div className="flex-1" />
        {me && (
          <div className="mx-2 rounded-[14px] bg-white/6 p-3">
            <p className="truncate text-label-m text-white">@{me.username}</p>
            <p lang={locale} className="text-caption text-white/60">
              {t({ en: "Admin", km: "អ្នកគ្រប់គ្រង" })}
            </p>
          </div>
        )}
        <Link
          href="/home"
          lang={locale}
          className="mt-2 flex h-10 items-center gap-2 rounded-[12px] px-3 text-label-m text-white/75 outline-none hover:bg-white/6 hover:text-white focus-visible:shadow-focus"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> {t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}
        </Link>
      </aside>

      <header className="sticky top-0 z-30 bg-ink-raised lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Brand />
          <Link
            href="/home"
            lang={locale}
            className="rounded-full px-3 py-1.5 text-label-m text-white/80 hover:bg-white/10"
          >
            {t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}
          </Link>
        </div>
        <nav aria-label="Trust & Safety" className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2">
          {link}
        </nav>
      </header>
    </>
  )
}
