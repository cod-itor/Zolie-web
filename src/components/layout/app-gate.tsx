"use client"

/**
 * Protects the signed-in app routes. The Firebase session lives in the browser, so this runs client-side:
 * - loading        → shell-shaped skeleton (no layout shift when the page appears)
 * - signed-out     → public pages (posts, profiles, events, clips, tags, places, sounds) open in guest
 *                    mode with join prompts; everything else goes to /login?next=…; /home → /guest
 * - needs-profile  → /signup/profile (Firebase account without a Zolie profile, e.g. first Google sign-in)
 * - suspended      → full-screen notice with the end date and a log-out button
 * - error          → calm retry (offline, server error)
 */
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { LogOut, ShieldAlert } from "lucide-react"

import { InlineError } from "@/components/shared/data-states"
import { GuestGate } from "@/components/guest/guest-gate"
import { DeletionBanner } from "@/components/layout/deletion-banner"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

const PUBLIC_PREFIXES = ["/post", "/u", "/events", "/clips", "/tag", "/place", "/sounds"]
const PRIVATE_EXCEPTIONS = [
  /^\/events\/new$/,
  /^\/events\/[^/]+\/edit$/,
  /^\/clips\/upload$/,
  /^\/u\/[^/]+\/(saved|collections)/,
]
const isPublic = (path: string) =>
  PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`)) && !PRIVATE_EXCEPTIONS.some((r) => r.test(path))

export function AppGate({ children }: { children: React.ReactNode }) {
  const session = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const { status } = session
  const guestOk = isPublic(pathname)

  useEffect(() => {
    if (status === "signed-out" && !guestOk) {
      router.replace(pathname === "/home" ? "/guest" : `/login?next=${encodeURIComponent(pathname)}`)
    } else if (status === "needs-profile") {
      router.replace("/signup/profile")
    }
  }, [status, guestOk, pathname, router])

  if (status === "ready")
    return (
      <>
        <DeletionBanner />
        {children}
      </>
    )
  if (status === "signed-out" && guestOk) return <GuestGate>{children}</GuestGate>
  if (status === "suspended") return <SuspendedScreen />
  if (status === "error")
    return (
      <div className="mx-auto max-w-md px-4 pt-24">
        <InlineError error={session.error} onRetry={session.retry} />
      </div>
    )
  return <ShellSkeleton />
}

function ShellSkeleton() {
  return (
    <div className="mx-auto flex max-w-[1180px] gap-6 px-4 pt-6 md:px-6" aria-busy="true" aria-label="Loading">
      <div className="flex min-w-0 flex-1 flex-col gap-5 lg:max-w-[600px]">
        <Skeleton className="h-[92px] rounded-[24px]" />
        <Skeleton className="h-[420px] rounded-[24px]" />
        <Skeleton className="h-[320px] rounded-[24px]" />
      </div>
      <div className="hidden w-[320px] shrink-0 flex-col gap-5 xl:flex">
        <Skeleton className="h-[180px] rounded-[24px]" />
        <Skeleton className="h-[260px] rounded-[24px]" />
      </div>
    </div>
  )
}

export function SuspendedScreen() {
  const { me, signOut } = useSession()
  const { t, locale } = useLocale()
  const until = me?.suspendedUntil
    ? new Intl.DateTimeFormat(locale === "km" ? "km-KH" : "en-GB", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Asia/Phnom_Penh",
      }).format(new Date(me.suspendedUntil))
    : null
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md animate-scale-in rounded-[28px] border border-line bg-surface p-8 text-center shadow-lg">
        <LogoMark className="mx-auto size-10" />
        <span className="mx-auto mt-6 flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldAlert className="size-8" />
        </span>
        <h1 className="mt-5 text-h2">{t({ en: "Your account is suspended", km: "គណនីរបស់អ្នកត្រូវបានផ្អាក" })}</h1>
        <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
          {until
            ? t({
                en: `You can use Zolie again after ${until}.`,
                km: `អ្នកអាចប្រើ Zolie ម្តងទៀតបន្ទាប់ពី ${until}។`,
              })
            : t({
                en: "You can’t post, comment or message while your account is suspended.",
                km: "អ្នកមិនអាចបង្ហោះ បញ្ចេញមតិ ឬផ្ញើសារបានទេ ពេលគណនីត្រូវបានផ្អាក។",
              })}
        </p>
        <p className="mt-2 text-body-s text-faint">
          {t({
            en: "We sent the reason to your notifications and email.",
            km: "យើងបានផ្ញើមូលហេតុទៅការជូនដំណឹង និងអ៊ីមែលរបស់អ្នក។",
          })}
        </p>
        <Button variant="outline" size="lg" className="mt-6 w-full press" onClick={() => void signOut()}>
          <LogOut /> {t({ en: "Log out", km: "ចាកចេញ" })}
        </Button>
      </div>
    </main>
  )
}
