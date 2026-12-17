"use client"

import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/lib/i18n/locale"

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
