"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, ChevronRight, CircleHelp, Heart, KeyRound, Languages, Laptop, Lock, Trash2, User } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { cn } from "@/lib/utils"
import { me } from "@/mocks/users"

export const SETTINGS_NAV = [
  { href: "/settings/account", label: "Account", icon: User },
  { href: "/settings/privacy", label: "Privacy", icon: Lock },
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/settings/language", label: "Language & theme", icon: Languages },
  { href: "/settings/devices", label: "Devices", icon: Laptop },
  { href: "/settings/security", label: "Password & security", icon: KeyRound },
  { href: "/sneh/profile", label: "Sneh", icon: Heart },
  { href: "/settings/help", label: "Help & safety", icon: CircleHelp },
  { href: "/settings/delete", label: "Delete account", icon: Trash2, danger: true },
]

/** Settings navigation card (desktop) / list (phones, on /settings). */
export function SettingsNav({ pathname }: { pathname: string }) {
  const isIndex = pathname === "/settings"
  return (
    <nav
      aria-label="Settings"
      className={cn(
        "w-full shrink-0 md:sticky md:top-7 md:block md:w-[212px] md:self-start md:rounded-[24px] md:border md:border-line md:bg-surface md:p-2.5",
        isIndex ? "block" : "hidden",
      )}
    >
      <h1 className="hidden px-2.5 pt-2 pb-3 text-h3 md:block">Settings</h1>
      <Link
        href="/u/sreypich.k"
        className="mb-4 flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3 md:hidden"
      >
        <UserAvatar src={me.avatarUrl} alt="" size={48} />
        <span className="flex-1">
          <span className="block text-title-m">{me.displayName}</span>
          <span className="block text-caption text-faint">@{me.username} · View profile</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" />
      </Link>
      <ul className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-1.5 md:border-0 md:bg-transparent md:p-0">
        {SETTINGS_NAV.map((item) => {
          const active = pathname === item.href || (isIndex && item.href === "/settings/account" && false)
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-12 items-center gap-3 rounded-[14px] px-3 text-body-m transition-colors outline-none focus-visible:shadow-focus md:h-10 md:text-label-m md:font-medium",
                  active
                    ? "bg-brand-soft text-on-soft"
                    : item.danger
                      ? "text-danger hover:bg-danger-soft"
                      : "text-foreground hover:bg-subtle",
                )}
              >
                <item.icon className="size-[18px]" />
                <span className="flex-1">{item.label}</span>
                <ChevronRight className="size-4 text-muted-foreground md:hidden" />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function SettingsNavAuto() {
  return <SettingsNav pathname={usePathname()} />
}
