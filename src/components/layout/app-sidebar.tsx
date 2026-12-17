"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChartNoAxesColumn, ChevronDown, LogOut, Moon, Plus, Settings, Shield, Sun, User } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

import { Logo, LogoMark } from "@/components/brand/logo"
import { CountBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { me } from "@/mocks/users"

import { CreateMenu } from "./create-menu"
import { NAV_BADGES, NAV_ITEMS, isActive } from "./nav-config"

/**
 * Desktop: 264px sidebar (≥1280px). Tablet: 84px icon rail (768–1279px).
 * Hidden on phones — MobileNav takes over.
 */
export function AppSidebar({ pathname }: { pathname: string }) {
  return (
    <aside
      aria-label="Main"
      className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface px-3 pt-6 pb-5 md:flex md:w-[84px] md:items-center xl:w-[264px] xl:items-stretch xl:px-4"
    >
      <Logo className="hidden xl:inline-flex" href="/home" />
      <Link href="/home" aria-label="Zolie home" className="rounded-md xl:hidden">
        <LogoMark className="size-10" />
      </Link>
      <nav className="mt-6 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item)
          const badge = item.badgeKey ? NAV_BADGES[item.badgeKey] : 0
          const link = (
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-12 items-center gap-3.5 rounded-md px-3.5 transition-colors outline-none focus-visible:shadow-focus",
                "md:w-12 md:justify-center md:px-0 xl:w-auto xl:justify-start xl:px-3.5",
                active ? "bg-brand-soft text-on-soft" : "text-foreground hover:bg-subtle",
              )}
            >
              <item.icon className="size-6 shrink-0" strokeWidth={active ? 2.1 : 1.8} />
              <span className={cn("hidden flex-1 xl:block", active ? "text-title-l" : "text-title-m")}>
                {item.label}
              </span>
              {badge > 0 && (
                <>
                  <CountBadge count={badge} className="hidden xl:inline-flex" />
                  <span className="absolute -top-0.5 -right-0.5 xl:hidden">
                    <CountBadge count={badge} className="h-[18px] min-w-[18px] px-1 text-[11px]" />
                  </span>
                </>
              )}
            </Link>
          )
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right" className="xl:hidden">
                {item.label}
              </TooltipContent>
            </Tooltip>
          )
        })}
      </nav>

      <CreateMenu>
        <Button size="lg" className="mt-5 hidden shadow-brand xl:inline-flex">
          <Plus /> Create
        </Button>
      </CreateMenu>
      <CreateMenu>
        <Button size="icon-lg" aria-label="Create" className="mt-5 size-[52px] shadow-brand xl:hidden">
          <Plus className="size-6" />
        </Button>
      </CreateMenu>

      <div className="mt-auto flex flex-col gap-2 pt-6 md:items-center xl:items-stretch">
        <Link
          href="/settings"
          aria-current={pathname.startsWith("/settings") ? "page" : undefined}
          className={cn(
            "flex h-12 items-center gap-3.5 rounded-md px-3.5 transition-colors outline-none focus-visible:shadow-focus md:w-12 md:justify-center md:px-0 xl:w-auto xl:justify-start xl:px-3.5",
            pathname.startsWith("/settings") ? "bg-brand-soft text-on-soft" : "text-foreground hover:bg-subtle",
          )}
        >
          <Settings className="size-6" strokeWidth={1.8} />
          <span className="hidden text-title-m xl:block">Settings</span>
        </Link>
        <AccountMenu />
      </div>
    </aside>
  )
}

function AccountMenu() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-3 rounded-[16px] transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus xl:border xl:border-line xl:p-2.5"
          aria-label="Account menu"
        >
          <UserAvatar src={me.avatarUrl} alt="" size={40} online />
          <span className="hidden min-w-0 flex-1 text-left xl:block">
            <span className="block truncate text-title-s text-foreground">{me.displayName}</span>
            <span className="block truncate text-caption text-faint">@{me.username}</span>
          </span>
          <ChevronDown className="hidden size-5 text-muted-foreground xl:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel className="text-caption text-faint">Signed in as @{me.username}</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href={`/u/${me.username}`}>
            <User /> View profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/insights">
            <ChartNoAxesColumn /> Insights
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/admin/reports">
            <Shield /> Moderation
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild variant="destructive">
          <Link href="/">
            <LogOut /> Log out
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Reads the current URL; render inside <Suspense> (see app/(app)/layout.tsx). */
export function AppSidebarAuto() {
  return <AppSidebar pathname={usePathname()} />
}
