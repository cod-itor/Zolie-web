"use client"

import { createContext, useContext } from "react"
import { cn } from "@/lib/utils"

import { useLocale } from "@/lib/i18n/locale"

export type Lang = "en" | "km"

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} })

/** The landing's EN / ខ្មែរ switch is the app-wide language, so the choice carries into login, signup and the app. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const { locale, setLocale } = useLocale()
  return <LangContext.Provider value={{ lang: locale, setLang: setLocale }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

/** Hero copy in both languages. Feature labels stay English, content is Khmer-first. */
export const COPY = {
  en: {
    login: "Log in",
    signup: "Sign up",
    pill: "Built in Phnom Penh, for all 25 provinces",
    pillShort: "Built in Phnom Penh",
    headline: "One app for everything Cambodia shares.",
    sub: "Your feed, Clips, 24-hour stories, chats and what’s on this weekend — in English and Khmer. And if you’re 18+, Sneh: dating that stays separate from your main profile.",
    cta: "Create your free account",
    guest: "Browse as a guest",
    proof: "120K+ people already on Zolie",
    proofSub: "from Phnom Penh to Ratanakiri",
  },
  km: {
    login: "ចូល",
    signup: "ចុះឈ្មោះ",
    pill: "បង្កើតនៅភ្នំពេញ សម្រាប់ទាំង ២៥ ខេត្ត",
    pillShort: "បង្កើតនៅភ្នំពេញ",
    headline: "កម្មវិធីតែមួយ សម្រាប់អ្វីៗដែលកម្ពុជាចែករំលែក។",
    sub: "ព័ត៌មាន ក្លីប រឿង ២៤ម៉ោង ការជជែក និងកម្មវិធីចុងសប្តាហ៍ — ជាភាសាខ្មែរ និងអង់គ្លេស។ ហើយបើអ្នកអាយុ ១៨+ ស្នេហ៍៖ ការណាត់ជួបដែលនៅដាច់ដោយឡែកពីប្រវត្តិរូបរបស់អ្នក។",
    cta: "បង្កើតគណនីឥតគិតថ្លៃ",
    guest: "មើលជាភ្ញៀវ",
    proof: "មនុស្សជាង ១២០ពាន់នាក់ កំពុងប្រើ Zolie",
    proofSub: "ពីភ្នំពេញ ដល់រតនគិរី",
  },
} as const

export function useCopy() {
  const { lang } = useLang()
  return COPY[lang]
}

/** EN / ខ្មែរ glass switch */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang()
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={cn("flex gap-0.5 rounded-full border border-white/15 bg-white/10 p-[3px] backdrop-blur-md", className)}
    >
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
          lang={value === "km" ? "km" : undefined}
          className={cn(
            "flex h-8 items-center rounded-full px-3 text-label-s transition-colors outline-none focus-visible:shadow-focus",
            value === "km" && "font-khmer text-[13px] leading-none",
            lang === value ? "bg-white/90 text-ink" : "text-white/75 hover:text-white",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
