"use client"

import { MobileHeader } from "@/components/layout/mobile-header"
import { useLocale } from "@/lib/i18n/locale"

const TITLE = { en: "New clip", km: "ក្លីបថ្មី" }

export function UploadClipMobileHeader() {
  const { t, locale } = useLocale()
  return <MobileHeader title={<span lang={locale}>{t(TITLE)}</span>} backHref="/clips" />
}

export function UploadClipHeading() {
  const { t, locale } = useLocale()
  return (
    <h1 lang={locale} className="mb-6 hidden text-h3 md:block">
      {t(TITLE)}
    </h1>
  )
}
