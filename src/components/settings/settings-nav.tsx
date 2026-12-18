"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  CircleHelp,
  Heart,
  KeyRound,
  Languages,
  Laptop,
  Lock,
  LogOut,
  Trash2,
  User,
  type LucideIcon,
} from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { useMaybeMe, useSession } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { SETTINGS_NAV as SETTINGS_NAV_CLASS, SETTINGS_TITLE_ROW } from "./settings-shell"

export const SETTINGS_NAV: { href: string; label: Copy; icon: LucideIcon; danger?: boolean }[] = [
  { href: "/settings/account", label: { en: "Account", km: "គណនី" }, icon: User },
  { href: "/settings/privacy", label: { en: "Privacy", km: "ឯកជនភាព" }, icon: Lock },
  { href: "/settings/notifications", label: { en: "Notifications", km: "ការជូនដំណឹង" }, icon: Bell },
  { href: "/settings/language", label: { en: "Language & theme", km: "ភាសា និងរចនាប័ទ្ម" }, icon: Languages },
  { href: "/settings/devices", label: { en: "Devices", km: "ឧបករណ៍" }, icon: Laptop },
  { href: "/settings/security", label: { en: "Password & security", km: "ពាក្យសម្ងាត់ និងសុវត្ថិភាព" }, icon: KeyRound },
  { href: "/sneh/profile", label: { en: "Sneh", km: "ស្នេហ៍" }, icon: Heart },
  { href: "/settings/help", label: { en: "Help & safety", km: "ជំនួយ និងសុវត្ថិភាព" }, icon: CircleHelp },
  { href: "/settings/delete", label: { en: "Delete account", km: "លុបគណនី" }, icon: Trash2, danger: true },
]

/**
 * Settings menu. Desktop: a plain column with a divider on its right, next to the app sidebar (no card),
 * its heading level with the page title. Phones (/settings only): profile card + one list card.
 * Log out and Delete account sit at the end, below a divider; only Delete account is red.
 */
export function SettingsNav({ pathname }: { pathname: string }) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { signOut } = useSession()
  const router = useRouter()
  const isIndex = pathname === "/settings"
  const main = SETTINGS_NAV.filter((i) => !i.danger)
  const danger = SETTINGS_NAV.filter((i) => i.danger)
  const rowClass =
    "flex min-h-12 w-full items-center gap-3 rounded-[12px] px-3 py-1.5 text-left text-body-m transition-colors duration-micro outline-none focus-visible:shadow-focus md:min-h-11 md:text-label-l md:font-medium"
  const link = (item: (typeof SETTINGS_NAV)[number]) => {
    const active =
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`) ||
      (pathname === "/settings/profile" && item.href === "/settings/account")
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            rowClass,
            active
              ? "bg-brand-soft text-on-soft"
              : item.danger
                ? "text-danger hover:bg-danger-soft"
                : "text-foreground hover:bg-subtle",
          )}
        >
          <item.icon className={cn("size-5 shrink-0", !active && !item.danger && "text-muted-foreground")} />
          <span className="flex-1">{t(item.label)}</span>
          <ChevronRight className="size-4 text-muted-foreground md:hidden" />
        </Link>
      </li>
    )
  }
  return (
    <nav
      aria-label={t({ en: "Settings", km: "ការកំណត់" })}
      lang={locale}
      className={cn(SETTINGS_NAV_CLASS, isIndex ? "block" : "hidden")}
    >
      <h1 className={cn(SETTINGS_TITLE_ROW, "mb-5 hidden px-3 text-h2 md:flex")}>
        {t({ en: "Settings", km: "ការកំណត់" })}
      </h1>
      {/* Phones: same "← Title" header as every settings sub-page */}
      <header className={cn(SETTINGS_TITLE_ROW, "mb-4 md:hidden")}>
        <Link
          href={me ? `/u/${me.username}` : "/home"}
          aria-label={t({ en: "Back", km: "ត្រឡប់" })}
          className="flex size-10 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:shadow-focus"
        >
          <ArrowLeft className="size-6" />
        </Link>
        <span className="text-h2">{t({ en: "Settings", km: "ការកំណត់" })}</span>
      </header>
      {me ? (
        <Link
          href={`/u/${me.username}`}
          className="mb-4 flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3 outline-none focus-visible:shadow-focus md:hidden"
        >
          <UserAvatar src={me.avatarUrl} name={me.displayName} alt="" size={48} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-m">{me.displayName}</span>
            <span className="block truncate text-caption text-faint">
              @{me.username} · {t({ en: "View profile", km: "មើលប្រវត្តិរូប" })}
            </span>
          </span>
          <ChevronRight className="size-5 text-muted-foreground" />
        </Link>
      ) : (
        <Skeleton className="mb-4 h-[74px] rounded-[20px] md:hidden" />
      )}
      <ul className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-1.5 md:border-0 md:bg-transparent md:p-0">
        {main.map(link)}
        <li role="separator" aria-hidden="true" className="mx-3 my-2 border-t border-line" />
        <li>
          <button
            type="button"
            onClick={async () => {
              await signOut()
              router.replace("/")
            }}
            className={cn(rowClass, "text-foreground hover:bg-subtle")}
          >
            <LogOut className="size-5 shrink-0 text-muted-foreground" />
            <span className="flex-1">{t({ en: "Log out", km: "ចាកចេញ" })}</span>
          </button>
        </li>
        {danger.map(link)}
      </ul>
    </nav>
  )
}

export function SettingsNavAuto() {
  return <SettingsNav pathname={usePathname()} />
}
