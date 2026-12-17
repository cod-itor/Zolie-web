"use client"

/**
 * UI language (EN / ខ្មែរ). Stored in localStorage, adopted from /me settings after sign-in.
 *   const { locale, setLocale, t } = useLocale()
 *   t({ en: "Log in", km: "ចូល" })
 * Khmer text must be rendered with lang="km" (gets Kantumruy Pro + taller line height).
 *
 * The language lives in a small external store read with useSyncExternalStore: the server always renders
 * English, and EVERY component hydrates with English (the server snapshot), then switches to the saved
 * language right after. That includes Suspense boundaries that stream in and hydrate later (e.g. the
 * profile header): with a context-held state they would hydrate with the already-switched language and
 * fail with a hydration mismatch.
 */
import { useEffect, useMemo, useSyncExternalStore } from "react"

import type { Locale } from "@/lib/api/errors"

export type { Locale }
export type Copy = { en: string; km: string }

const KEY = "zolie-locale"

const savedLocale = (): Locale | null => {
  try {
    const v = localStorage.getItem(KEY)
    return v === "km" || v === "en" ? v : null
  } catch {
    return null
  }
}

// ── store ───────────────────────────────────────────────────────────
let current: Locale | null = null
const listeners = new Set<() => void>()

function read(): Locale {
  if (current === null) current = savedLocale() ?? "en"
  return current
}

function write(l: Locale) {
  if (read() === l) return
  current = l
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  // Another tab changed the language
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && (e.newValue === "km" || e.newValue === "en")) write(e.newValue)
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}

const serverLocale = (): Locale => "en"

/** The person's explicit choice: applied and remembered on this device */
function setLocale(l: Locale) {
  try {
    localStorage.setItem(KEY, l)
  } catch {}
  write(l)
}

/** A default from the server (GET /me settings): applied only if nobody chose a language on this device */
function adoptLocale(l: Locale) {
  if (!savedLocale()) write(l)
}

interface LocaleValue {
  locale: Locale
  setLocale: (l: Locale) => void
  adoptLocale: (l: Locale) => void
  t: (copy: Copy) => string
}

/** Keeps <html lang> in sync with the current language. */
export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, read, serverLocale)
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return children
}

export function useLocale(): LocaleValue {
  const locale = useSyncExternalStore(subscribe, read, serverLocale)
  return useMemo(() => ({ locale, setLocale, adoptLocale, t: (c: Copy) => (locale === "km" ? c.km : c.en) }), [locale])
}
