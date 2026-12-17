"use client"

import { createContext, useContext, useEffect } from "react"
import { cn } from "@/lib/utils"

import { useLocale } from "@/lib/i18n/locale"

export type Lang = "en" | "km"

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} })

/**
 * Runs before the landing paints: shows the saved language straight away (no English flash, no layout shift for
 * Khmer readers). Must stay tiny and dependency-free.
 */
export const LANG_BOOT_SCRIPT = `(function(){try{var l=localStorage.getItem("zolie-locale");document.documentElement.setAttribute("data-zl",l==="km"?"km":"en")}catch(e){}})()`

function savedLang(): Lang | null {
  try {
    const v = localStorage.getItem("zolie-locale")
    return v === "km" || v === "en" ? v : null
  } catch {
    return null
  }
}

/** The landing's EN / ខ្មែរ switch is the app-wide language, so the choice carries into login, signup and the app. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const { locale, setLocale } = useLocale()
  useEffect(() => {
    // The app's locale starts as "en" and restores the saved choice one render later; don't flip the page back to
    // English in between.
    if (locale === "en" && savedLang() === "km") return
    document.documentElement.setAttribute("data-zl", locale)
  }, [locale])
  return <LangContext.Provider value={{ lang: locale, setLang: setLocale }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

/** EN / ខ្មែរ glass switch */
export function LangSwitch({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const { lang, setLang } = useLang()
  return (
    <div
      role="radiogroup"
      aria-label="Language · ភាសា"
      className={cn(
        "relative grid grid-cols-2 rounded-full border p-[3px]",
        tone === "dark" ? "border-white/15 bg-white/10" : "border-line bg-surface",
        className,
      )}
    >
      {/* sliding thumb (transform only) */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
          tone === "dark" ? "bg-white" : "bg-primary",
          lang === "km" && "translate-x-full",
        )}
      />
      {(
        [
          ["en", "EN"],
          ["km", "ខ្មែរ"],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={lang === value}
          onClick={() => setLang(value)}
          lang={value}
          className={cn(
            "relative z-10 flex h-11 min-w-12 items-center justify-center rounded-full px-3 text-label-s transition-colors outline-none focus-visible:shadow-focus sm:h-8",
            value === "km" && "font-khmer text-[13px] leading-none",
            lang === value
              ? tone === "dark"
                ? "text-ink"
                : "text-primary-foreground"
              : tone === "dark"
                ? "text-white/75 hover:text-white"
                : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
