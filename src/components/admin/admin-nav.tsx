"use client"

/**
 * Trust & Safety shell. Only useSession().isAdmin sees it; everyone else gets a 403 screen
 * (the backend enforces it too: /admin/* answers 403 FORBIDDEN for non-admins).
 */
import { Suspense, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowLeft, Flag, History, ShieldCheck, ShieldX, Users } from "lucide-react"

import { LogoMark } from "@/components/brand/logo"
import { AppSidebarAuto } from "@/components/layout/app-sidebar"
import { MobileNavAuto } from "@/components/layout/mobile-nav"
import { InlineError } from "@/components/shared/data-states"
import { AdminSkeleton } from "@/components/events/page-skeletons"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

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
    // Session restore: the admin shell + this page’s skeleton (never a blank screen)
    return (
      <AdminSkeleton
        page={
          /^\/admin\/users\/./.test(pathname)
            ? "user"
            : pathname.startsWith("/admin/users")
              ? "users"
              : pathname.startsWith("/admin/actions")
                ? "actions"
                : "reports"
        }
      />
    )
  }
  if (!session.isAdmin || status === "suspended") return <Forbidden />

  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-full bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <StaffBand />
      <div className="lg:flex">
        <AdminNav pathname={pathname} />
        <div id="admin-main" className="min-w-0 flex-1">
          {children}
        </div>
      </div>
    </div>
  )
}

/** Thin ink band across the top: the only “staff mode” signal; the rest looks like the app. */
function StaffBand() {
  const { t, locale } = useLocale()
  const { me } = useSession()
  return (
    <div className="sticky top-0 z-40 flex h-9 items-center gap-2 bg-ink px-4 text-caption text-white/85">
      <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
      <span lang={locale} className="truncate">
        {t({ en: "Staff mode · Trust & Safety", km: "របៀបបុគ្គលិក · សុវត្ថិភាព" })}
      </span>
      {me && <span className="ml-auto hidden truncate text-white/60 sm:inline">@{me.username}</span>}
      <Link
        href="/home"
        lang={locale}
        className="ml-auto flex h-9 items-center gap-1.5 rounded-full px-2 text-label-s text-white outline-none hover:underline focus-visible:shadow-focus sm:ml-3"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" /> {t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}
      </Link>
    </div>
  )
}

/** 403 for signed-in people who aren’t admins. */
export function Forbidden() {
  const { t, locale } = useLocale()
  // Inside the app frame (sidebar on desktop, bottom bar on phones) like the 404, never a bare page
  return (
    <div className="flex min-h-dvh bg-background">
      <Suspense fallback={<div className="hidden w-(--sb-flow) shrink-0 md:block" />}>
        <AppSidebarAuto />
      </Suspense>
      <main id="main" className="flex min-w-0 flex-1 items-center justify-center px-4 pt-10 pb-36 md:px-6 md:pb-16">
        <div className="flex w-full max-w-md animate-scale-in flex-col items-center text-center">
          <LogoMark className="size-12" title="" />
          <span className="mt-5 flex size-14 items-center justify-center rounded-full bg-subtle text-muted-foreground">
            <ShieldX className="size-7" />
          </span>
          <p className="mt-4 text-overline text-faint">403</p>
          <h1 lang={locale} className="mt-1 text-h2">
            {t({ en: "This area is for the Trust & Safety team", km: "ផ្នែកនេះសម្រាប់ក្រុមសុវត្ថិភាព" })}
          </h1>
          <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
            {t({
              en: "Your account doesn’t have admin access. If you think it should, ask a Zolie admin.",
              km: "គណនីរបស់អ្នកមិនមានសិទ្ធិអ្នកគ្រប់គ្រងទេ។ សូមសួរអ្នកគ្រប់គ្រង Zolie ។",
            })}
          </p>
          <Button asChild size="lg" className="mt-6 press" lang={locale}>
            <Link href="/home">{t({ en: "Back to Zolie", km: "ត្រឡប់ទៅ Zolie" })}</Link>
          </Button>
        </div>
      </main>
      <Suspense fallback={null}>
        <MobileNavAuto />
      </Suspense>
    </div>
  )
}

function Brand() {
  const { t, locale } = useLocale()
  return (
    <Link
      href="/admin/reports"
      className="flex items-center gap-3 rounded-[12px] outline-none focus-visible:shadow-focus"
    >
      <LogoMark className="size-9" title="" />
      <span className="leading-tight">
        <span className="block text-title-m text-foreground">Zolie</span>
        <span lang={locale} className="block text-caption text-muted-foreground">
          {t({ en: "Trust & Safety", km: "សុវត្ថិភាព" })}
        </span>
      </span>
    </Link>
  )
}

/** Left nav (≥1024px) / top tab row (phones, tablets): Reports · Accounts · Actions log. Same look as the app sidebar. */
export function AdminNav({ pathname }: { pathname: string }) {
  const { t, locale } = useLocale()
  // Open-report count from GET /admin/stats (refreshes every minute while visible)
  const stats = useApi(["admin-stats"], () => api.admin.stats(), { refreshInterval: 60_000 })
  const count = stats.data?.openReports ?? 0
  const items = [
    { href: "/admin/reports", icon: Flag, label: { en: "Reports", km: "របាយការណ៍" }, badge: count },
    { href: "/admin/users", icon: Users, label: { en: "Accounts", km: "គណនី" }, badge: 0 },
    { href: "/admin/actions", icon: History, label: { en: "Actions log", km: "កំណត់ហេតុសកម្មភាព" }, badge: 0 },
  ]
  const links = items.map((it) => {
    const active = pathname.startsWith(it.href)
    return (
      <Link
        key={it.href}
        href={it.href}
        aria-current={active ? "page" : undefined}
        lang={locale}
        className={cn(
          "flex h-11 shrink-0 items-center gap-3 rounded-[12px] px-3 text-label-l whitespace-nowrap transition-colors duration-micro outline-none focus-visible:shadow-focus lg:h-10",
          active ? "bg-brand-soft text-on-soft" : "text-muted-foreground hover:bg-subtle hover:text-foreground",
        )}
      >
        <it.icon className="size-[18px] shrink-0" aria-hidden="true" />
        <span className="flex-1">{t(it.label)}</span>
        {it.badge > 0 && (
          <span
            key={it.badge}
            className="animate-pop rounded-full bg-surface px-2 py-0.5 text-label-s text-foreground tabular-nums shadow-sm"
          >
            {it.badge}
          </span>
        )}
      </Link>
    )
  })
  return (
    <>
      <aside
        aria-label="Trust & Safety"
        className="sticky top-9 hidden h-[calc(100dvh-2.25rem)] w-[240px] shrink-0 flex-col border-r border-line bg-surface px-3 pt-5 pb-5 lg:flex"
      >
        <div className="px-2">
          <Brand />
        </div>
        <nav className="mt-6 flex flex-col gap-1">{links}</nav>
      </aside>

      <header className="sticky top-9 z-30 border-b border-line bg-surface/95 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center px-4">
          <Brand />
        </div>
        <nav aria-label="Trust & Safety" className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2">
          {links}
        </nav>
      </header>
    </>
  )
}
