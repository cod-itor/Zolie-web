"use client"

/**
 * UI language (EN / ខ្មែរ). Stored in localStorage, adopted from /me settings after sign-in.
 *   const { locale, setLocale, t } = useLocale()
 *   t({ en: "Log in", km: "ចូល" })
 * Khmer text must be rendered with lang="km" (gets Kantumruy Pro + taller line height).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

import type { Locale } from "@/lib/api/errors"

export type { Locale }
export type Copy = { en: string; km: string }

const KEY = "zolie-locale"

interface LocaleContextValue {
  locale: Locale
  /** The person's explicit choice: applied and remembered on this device */
  setLocale: (l: Locale) => void
  /** A default from the server (GET /me settings): applied only if nobody chose a language on this device */
  adoptLocale: (l: Locale) => void
  t: (copy: Copy) => string
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  setLocale: () => {},
  adoptLocale: () => {},
  t: (c) => c.en,
})

const savedLocale = (): Locale | null => {
  try {
    const v = localStorage.getItem(KEY)
    return v === "km" || v === "en" ? v : null
  } catch {
    return null
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en")

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY)
      // Restoring a saved preference after hydration (localStorage isn't readable on the server)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "km" || saved === "en") setLocaleState(saved)
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {}
  }, [])

  const adoptLocale = useCallback((l: Locale) => {
    if (!savedLocale()) setLocaleState(l)
  }, [])

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, adoptLocale, t: (c) => (locale === "km" ? c.km : c.en) }),
    [locale, setLocale, adoptLocale],
  )
  return <LocaleContext value={value}>{children}</LocaleContext>
}

export const useLocale = () => useContext(LocaleContext)
