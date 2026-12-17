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

/** Settings navigation card (desktop) / list (phones, on /settings). */
export function SettingsNav({ pathname }: { pathname: string }) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { signOut } = useSession()
  const router = useRouter()
  const isIndex = pathname === "/settings"
  return (
    <nav
      aria-label={t({ en: "Settings", km: "ការកំណត់" })}
      lang={locale}
      className={cn(
        "w-full shrink-0 md:sticky md:top-7 md:block md:w-[220px] md:self-start md:rounded-[24px] md:border md:border-line md:bg-surface md:p-2.5",
        isIndex ? "block" : "hidden",
      )}
    >
      <h1 className="hidden px-2.5 pt-2 pb-3 text-h3 md:block">{t({ en: "Settings", km: "ការកំណត់" })}</h1>
      {/* Phones: same "← Title" header as every settings sub-page */}
      <header className="mb-4 flex items-center gap-2 md:hidden">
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
        {SETTINGS_NAV.map((item) => {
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
                  "flex min-h-12 items-center gap-3 rounded-[14px] px-3 py-1.5 text-body-m transition-colors duration-micro outline-none focus-visible:shadow-focus md:min-h-10 md:text-label-m md:font-medium",
                  active
                    ? "bg-brand-soft text-on-soft"
                    : item.danger
                      ? "text-danger hover:bg-danger-soft"
                      : "text-foreground hover:bg-subtle",
                )}
              >
                <item.icon className="size-[18px] shrink-0" />
                <span className="flex-1">{t(item.label)}</span>
                <ChevronRight className="size-4 text-muted-foreground md:hidden" />
              </Link>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={async () => {
              await signOut()
              router.replace("/")
            }}
            className="flex min-h-12 w-full items-center gap-3 rounded-[14px] px-3 py-1.5 text-left text-body-m text-danger transition-colors duration-micro outline-none hover:bg-danger-soft focus-visible:shadow-focus md:min-h-10 md:text-label-m md:font-medium"
          >
            <LogOut className="size-[18px] shrink-0" />
            <span className="flex-1">{t({ en: "Log out", km: "ចាកចេញ" })}</span>
          </button>
        </li>
      </ul>
    </nav>
  )
}

export function SettingsNavAuto() {
  return <SettingsNav pathname={usePathname()} />
}
