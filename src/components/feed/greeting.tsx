"use client"

import { useSyncExternalStore } from "react"

import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"
import { useMaybeMe } from "@/lib/auth/session"
import { todayLabel } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

const MINUTE = 60_000
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, MINUTE)
  return () => clearInterval(id)
}
// Rounded to the minute so the value stays stable between renders
const clientNow = () => (USE_MOCKS ? DEMO_NOW : Math.floor(Date.now() / MINUTE) * MINUTE)
const serverNow = () => (USE_MOCKS ? DEMO_NOW : null)

/** Hour of day in Cambodia time */
const hourKH = (now: number) => new Date(now + 7 * 3_600_000).getUTCHours()

function hello(now: number) {
  const h = hourKH(now)
  if (h < 12) return { en: "Good morning", km: "អរុណសួស្តី" }
  if (h < 18) return { en: "Good afternoon", km: "ទិវាសួស្តី" }
  return { en: "Good evening", km: "សាយ័ណ្ហសួស្តី" }
}

/** "Good evening, Sreypich" + date and home city. Time-based parts are filled in the browser. */
export function Greeting() {
  const me = useMaybeMe()
  const { t, locale } = useLocale()
  const now = useSyncExternalStore(subscribe, clientNow, serverNow)
  if (!me) return null
  const firstName = me.displayName.split(" ")[0]
  const date = now ? todayLabel(now, locale) : null
  return (
    <div className="animate-fade-in">
      <h1 lang={locale} className="text-h2 text-foreground">
        {now ? t(hello(now)) : t({ en: "Welcome back", km: "សូមស្វាគមន៍" })}, {firstName}
      </h1>
      {(date || me.city) && (
        <p lang={locale} className="mt-0.5 text-body-s text-faint">
          {[date, me.city].filter(Boolean).join(" · ")}
        </p>
      )}
    </div>
  )
}
