"use client"

import { useLocale } from "@/lib/i18n/locale"

export function SkipLink() {
  const { t } = useLocale()
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {t({ en: "Skip to content", km: "រំលងទៅមាតិកា" })}
    </a>
  )
}
