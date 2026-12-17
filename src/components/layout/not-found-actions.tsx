"use client"

/** 404 buttons that fit the visitor: signed in → feed / search; signed out → log in / browse as guest. */
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

export function NotFoundActions({ size = "lg" }: { size?: "lg" | "default" }) {
  const { status } = useSession()
  const { t } = useLocale()
  if (status === "signed-out") {
    return (
      <>
        <Button size={size} className="press" asChild>
          <Link href="/login">{t({ en: "Log in", km: "ចូល" })}</Link>
        </Button>
        <Button size={size} variant="outline" className="press" asChild>
          <Link href="/guest">{t({ en: "Browse as a guest", km: "មើលជាភ្ញៀវ" })}</Link>
        </Button>
      </>
    )
  }
  return (
    <>
      <Button size={size} className="press" asChild>
        <Link href="/home">{t({ en: "Go to your feed", km: "ទៅកាន់ព័ត៌មានរបស់អ្នក" })}</Link>
      </Button>
      <Button size={size} variant="outline" className="press" asChild>
        <Link href="/search">{t({ en: "Search Zolie", km: "ស្វែងរកក្នុង Zolie" })}</Link>
      </Button>
    </>
  )
}
