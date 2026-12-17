"use client"

import { useEffect, useState } from "react"

import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"
import { shortDate, timeAgo } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

/**
 * "2h" / "5m ago" (EN) · "២ម៉ោង" (KM). Server HTML stays deterministic: demo mode uses the
 * fixed demo clock; live mode first shows the date, then switches to relative time in the browser.
 */
export function RelativeTime({ iso, long = false, className }: { iso: string; long?: boolean; className?: string }) {
  const { locale } = useLocale()
  const [now, setNow] = useState<number | null>(USE_MOCKS ? DEMO_NOW : null)
  useEffect(() => {
    if (USE_MOCKS) return
    const update = () => setNow(Date.now())
    update()
    const id = setInterval(update, 60_000)
    return () => clearInterval(id)
  }, [])
  const label = now === null ? shortDate(iso, locale) : timeAgo(iso, now, long, locale)
  return (
    <time dateTime={iso} lang={locale} className={className}>
      {label}
    </time>
  )
}
