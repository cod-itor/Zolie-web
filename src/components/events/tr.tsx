"use client"

import { useLocale } from "@/lib/i18n/locale"

/** Translated text for server pages (e.g. MobileHeader titles): <Tr en="Events" km="ព្រឹត្តិការណ៍" /> */
export function Tr({ en, km }: { en: string; km: string }) {
  const { t, locale } = useLocale()
  return <span lang={locale}>{t({ en, km })}</span>
}
