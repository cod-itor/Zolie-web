"use client"

/**
 * Left navigation of the app shell.
 * - Desktop (≥1280px): 256px sidebar, collapsible to a 76px icon rail; the choice is remembered.
 * - Tablet (768–1279px): 76px icon rail by default; expanding floats the full sidebar over the content.
 * - Phones: hidden — MobileNav (bottom bar) takes over.
 * Width animates (220ms, ease-out); labels fade; icons never move; tooltips only while collapsed.
 */
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ChartNoAxesColumn,
  ChevronDown,
  LogIn,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Shield,
  Sun,
  User,
  UserPlus,
} from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

import { LogoMark } from "@/components/brand/logo"
import { CountBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useSession } from "@/lib/auth/session"
import { useAuthHint, useHintUsername } from "@/lib/auth/session-hint"
import { useLocale } from "@/lib/i18n/locale"

import { CreateMenu } from "./create-menu"
import { guestNavItems, isActive, navItems } from "./nav-config"
import { useSidebar } from "./sidebar-state"
import { useNavBadges } from "./use-nav-badges"

/** Tab navigations skip shared-element morphs (see route-fade.tsx) */
const TAB = ["tab"]

const row =
  "group/row relative flex h-12 w-full items-center gap-3.5 overflow-hidden rounded-[14px] px-3.5 outline-none transition-colors duration-micro focus-visible:shadow-focus"
// Labels fade out fast (before the width shrinks) and fade in after it has grown — never "H…" mid-animation
const label =
  "min-w-0 flex-1 overflow-hidden whitespace-nowrap text-left opacity-0 transition-opacity duration-[120ms] ease-exit sb-open:opacity-100 sb-open:delay-100 sb-open:duration-standard sb-open:ease-enter"

/** Tooltip that only shows while the sidebar is collapsed */
function RailTip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" className="sb-open:hidden">
        {text}
      </TooltipContent>
    </Tooltip>
  )
}

export function AppSidebar({ pathname }: { pathname: string }) {
  const { status, me } = useSession()
  const { t } = useLocale()
  const { expanded, toggle, closeOverlay } = useSidebar()
  const badges = useNavBadges()
  const signedIn = status === "ready" && !!me
  // Session still restoring: a browser that was signed in last time keeps the member shell (skeletons in
  // the member-only spots) instead of flashing the guest buttons; a known guest gets the guest shell at once.
  const hint = useAuthHint()
  const lastUsername = useHintUsername()
  const restoring = status === "loading" && hint !== false
  const items = (
    signedIn || restoring
      ? navItems(
          // while restoring: the last signed-in profile (never a bare /u, which would 404 on prefetch)
          me ? `/u/${me.username}` : lastUsername ? `/u/${lastUsername}` : "/login",
        )
      : guestNavItems()
  ).filter((i) => !(i.adultOnly && me?.ageGroup === "teen"))
  const toggleLabel = expanded
    ? t({ en: "Collapse sidebar", km: "បង្រួមរបារចំហៀង" })
    : t({ en: "Expand sidebar", km: "ពង្រីករបារចំហៀង" })

  return (
    <>
      {/* Takes the rail's width in the page flow; the panel itself can be wider (floats on tablets) */}
      <div className="sticky top-0 z-40 hidden h-dvh w-(--sb-flow) shrink-0 transition-[width] duration-standard ease-enter md:block">
        <aside
          id="app-sidebar"
          aria-label="Main"
          className={cn(
            "absolute inset-y-0 left-0 flex w-(--sb) flex-col overflow-hidden border-r border-line bg-surface px-3.5 pt-5 pb-4",
            "transition-[width,box-shadow] duration-standard ease-enter max-xl:sb-open:shadow-xl",
          )}
        >
          {/* Expanded: logo + collapse button in one row. Collapsed (76px rail): logo, then a clearly
              styled expand button in its own row — always visible, 40×40, with tooltip + Ctrl/⌘+B. */}
          <div className="flex h-12 items-center gap-2 sb-closed:h-auto sb-closed:flex-col sb-closed:gap-3">
            <Link
              transitionTypes={TAB}
              href={signedIn || restoring ? "/home" : "/guest"}
              aria-label="Zolie home"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[14px] px-1.5 outline-none focus-visible:shadow-focus sb-closed:flex-none sb-closed:px-0"
            >
              <LogoMark className="size-9 shrink-0" />
              <span
                className={cn(
                  "text-[26px] leading-9 font-bold tracking-[-0.04em] text-foreground sb-closed:hidden",
                  "opacity-0 transition-opacity duration-[120ms] sb-open:opacity-100 sb-open:delay-100 sb-open:duration-standard",
                )}
              >
                zolie
              </span>
            </Link>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={toggleLabel}
                  aria-keyshortcuts="Control+B Meta+B"
                  aria-expanded={expanded}
                  aria-controls="app-sidebar"
                  className={cn(
                    "flex shrink-0 press items-center justify-center rounded-full outline-none focus-visible:shadow-focus",
                    "size-9 text-muted-foreground hover:bg-subtle hover:text-foreground",
                    "sb-closed:size-10 sb-closed:border sb-closed:border-line-default sb-closed:bg-subtle sb-closed:text-foreground sb-closed:hover:border-primary/40 sb-closed:hover:bg-brand-soft sb-closed:hover:text-on-soft",
                  )}
                >
                  {expanded ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {toggleLabel} <kbd className="ml-1 rounded border border-current/30 px-1 text-[11px]">Ctrl B</kbd>
              </TooltipContent>
            </Tooltip>
          </div>

          <nav className="mt-3 flex flex-col gap-1" aria-label="Primary">
            {items.map((item) => {
              const active = isActive(pathname, item)
              const badge = item.badgeKey && signedIn ? badges[item.badgeKey] : 0
              const text = t(item.label)
              return (
                <RailTip key={item.href} text={text}>
                  <Link
                    transitionTypes={TAB}
                    href={item.href}
                    onClick={closeOverlay}
                    aria-current={active ? "page" : undefined}
                    aria-label={badge ? `${text}, ${badge} new` : undefined}
                    className={cn(row, active ? "bg-brand-soft text-on-soft" : "text-foreground hover:bg-subtle")}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2.5 bottom-2.5 left-0 w-[3px] animate-scale-in rounded-full bg-primary"
                      />
                    )}
                    <item.icon className="size-6 shrink-0" strokeWidth={active ? 2.1 : 1.8} />
                    <span className={cn(label, active ? "text-title-m" : "text-title-m font-medium")}>{text}</span>
                    {badge > 0 && (
                      <>
                        <CountBadge count={badge} className="animate-pop sb-closed:hidden" />
                        <span className="absolute top-1.5 left-[30px] sb-open:hidden">
                          <CountBadge count={badge} className="h-[18px] min-w-[18px] animate-pop px-1 text-[11px]" />
                        </span>
                      </>
                    )}
                  </Link>
                </RailTip>
              )
            })}
          </nav>

          {signedIn ? (
            <CreateMenu>
              <button
                type="button"
                aria-label={t({ en: "Create", km: "បង្កើត" })}
                className={cn(
                  "mt-4 flex h-12 w-full press items-center gap-3 overflow-hidden rounded-full bg-primary px-3.5 text-primary-foreground shadow-brand outline-none hover:bg-primary/90 focus-visible:shadow-focus",
                )}
              >
                <Plus className="size-6 shrink-0" />
                <span className={cn(label, "text-label-l")}>{t({ en: "Create", km: "បង្កើត" })}</span>
              </button>
            </CreateMenu>
          ) : restoring ? (
            <Skeleton className="mt-4 h-12 w-full rounded-full" />
          ) : null}

          <div className="mt-auto flex flex-col gap-1 pt-4">
            {restoring ? (
              // Same footprint as Settings row + account button below
              <div aria-hidden="true" className="flex flex-col gap-1">
                <div className="flex h-12 items-center gap-3.5 px-3.5">
                  <Skeleton className="size-6 shrink-0 rounded-md" />
                  <Skeleton className="h-3.5 w-24 rounded-full sb-closed:hidden" />
                </div>
                <div className="flex items-center gap-3 rounded-[16px] p-1.5 sb-open:border sb-open:border-line sb-open:p-2">
                  <Skeleton className="size-9 shrink-0 rounded-full" />
                  <span className="flex flex-1 flex-col gap-1.5 sb-closed:hidden">
                    <Skeleton className="h-3 w-3/4 rounded-full" />
                    <Skeleton className="h-2.5 w-1/2 rounded-full" />
                  </span>
                </div>
              </div>
            ) : signedIn ? (
              <>
                <RailTip text={t({ en: "Settings", km: "ការកំណត់" })}>
                  <Link
                    transitionTypes={TAB}
                    href="/settings"
                    onClick={closeOverlay}
                    aria-current={pathname.startsWith("/settings") ? "page" : undefined}
                    className={cn(
                      row,
                      pathname.startsWith("/settings")
                        ? "bg-brand-soft text-on-soft"
                        : "text-foreground hover:bg-subtle",
                    )}
                  >
                    <Settings className="size-6 shrink-0" strokeWidth={1.8} />
                    <span className={cn(label, "text-title-m font-medium")}>{t({ en: "Settings", km: "ការកំណត់" })}</span>
                  </Link>
                </RailTip>
                <AccountMenu />
              </>
            ) : (
              <>
                <RailTip text={t({ en: "Log in", km: "ចូល" })}>
                  <Link
                    transitionTypes={TAB}
                    href={`/login?next=${encodeURIComponent(pathname)}`}
                    className={cn(row, "hover:bg-subtle")}
                  >
                    <LogIn className="size-6 shrink-0" strokeWidth={1.8} />
                    <span className={cn(label, "text-title-m font-medium")}>{t({ en: "Log in", km: "ចូល" })}</span>
                  </Link>
                </RailTip>
                <RailTip text={t({ en: "Create account", km: "បង្កើតគណនី" })}>
                  <Link
                    transitionTypes={TAB}
                    href="/signup"
                    className={cn(row, "bg-primary text-primary-foreground hover:bg-primary/90")}
                  >
                    <UserPlus className="size-6 shrink-0" strokeWidth={1.8} />
                    <span className={cn(label, "text-label-l")}>{t({ en: "Create account", km: "បង្កើតគណនី" })}</span>
                  </Link>
                </RailTip>
              </>
            )}
          </div>
        </aside>
      </div>
      {/* Tablet: tap outside the floating sidebar to close it */}
      {expanded && (
        <button
          type="button"
          aria-label={t({ en: "Close menu", km: "បិទម៉ឺនុយ" })}
          tabIndex={-1}
          onClick={closeOverlay}
          className="fixed inset-0 z-30 hidden animate-fade-in bg-black/25 md:block xl:hidden"
        />
      )}
    </>
  )
}

function AccountMenu() {
  const { me, isAdmin, signOut } = useSession()
  const router = useRouter()
  const { t } = useLocale()
  const { resolvedTheme, setTheme } = useTheme()
  if (!me) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-3 overflow-hidden rounded-[16px] p-1.5 text-left transition-colors duration-micro outline-none hover:bg-subtle focus-visible:shadow-focus",
            "sb-open:border sb-open:border-line sb-open:p-2",
          )}
          aria-label={t({ en: "Account menu", km: "ម៉ឺនុយគណនី" })}
        >
          <UserAvatar src={me.avatarUrl} alt="" name={me.displayName} size={36} online={me.settings.showOnlineStatus} />
          <span className={cn(label, "block")}>
            <span className="block truncate text-title-s text-foreground">{me.displayName}</span>
            <span className="block truncate text-caption text-faint">@{me.username}</span>
          </span>
          <ChevronDown className="size-5 shrink-0 text-muted-foreground sb-closed:hidden" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel className="text-caption text-faint">
          {t({ en: "Signed in as", km: "បានចូលជា" })} @{me.username}
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link transitionTypes={TAB} href={`/u/${me.username}`}>
            <User /> {t({ en: "View profile", km: "មើលប្រវត្តិរូប" })}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link transitionTypes={TAB} href="/insights">
            <ChartNoAxesColumn /> {t({ en: "Insights", km: "ស្ថិតិ" })}
          </Link>
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link transitionTypes={TAB} href="/admin/reports">
              <Shield /> {t({ en: "Moderation", km: "ការត្រួតពិនិត្យ" })}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          {resolvedTheme === "dark" ? t({ en: "Light mode", km: "ពន្លឺ" }) : t({ en: "Dark mode", km: "ងងឹត" })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={async () => {
            await signOut()
            router.replace("/")
          }}
        >
          <LogOut /> {t({ en: "Log out", km: "ចាកចេញ" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Reads the current URL; render inside <Suspense> (see app/(app)/layout.tsx). */
export function AppSidebarAuto() {
  return <AppSidebar pathname={usePathname()} />
}
