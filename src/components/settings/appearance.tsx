"use client"

/**
 * Language & theme (Figma: Settings · Language & theme) + data saver.
 *   language: PATCH /me/settings {locale} + useLocale().setLocale (instant)
 *   theme:    PATCH /me/settings {theme}  + next-themes setTheme (instant)
 *   data saver: PATCH /me/settings {dataSaver}
 */
import { useEffect } from "react"
import { Monitor, Moon, Sun, WifiOff } from "lucide-react"
import { useTheme } from "next-themes"

import { useHydrated } from "@/hooks/use-hydrated"
import { useMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { SettingsResponse } from "@/types/api"

import { ToggleRow } from "./settings-controls"
import { SettingsCard, SettingsPage } from "./settings-ui"
import { useSaveSettings } from "./use-settings"

export function Appearance() {
  const { t, locale, setLocale } = useLocale()
  const { theme, setTheme } = useTheme()
  const mounted = useHydrated()
  const me = useMe()
  const save = useSaveSettings()

  // The account's saved theme wins when this page opens (another device may have changed it)
  const saved = me.settings.theme
  useEffect(() => {
    if (mounted && saved && theme !== saved) setTheme(saved)
    // only when the saved value changes, not on every local change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, saved])

  function pickLocale(l: SettingsResponse["locale"]) {
    if (l === locale && me.settings.locale === l) return
    setLocale(l)
    void save({ locale: l })
  }

  function pickTheme(v: SettingsResponse["theme"]) {
    setTheme(v)
    void save({ theme: v })
  }

  const current = mounted ? (theme as SettingsResponse["theme"]) : saved

  return (
    <SettingsPage title={{ en: "Language & theme", km: "ភាសា និងរចនាប័ទ្ម" }}>
      <SettingsCard
        title={{ en: "Language", km: "ភាសា" }}
        description={{
          en: "Menus and buttons. Posts always show in the language they were written in.",
          km: "ម៉ឺនុយ និងប៊ូតុង។ ការបង្ហោះតែងបង្ហាញជាភាសាដែលគេសរសេរ។",
        }}
      >
        <div role="radiogroup" aria-label={t({ en: "Language", km: "ភាសា" })} className="grid gap-3 sm:grid-cols-2">
          {(
            [
              { v: "en", title: "English", sub: { en: "Default", km: "លំនាំដើម" } },
              { v: "km", title: "ភាសាខ្មែរ", sub: { en: "Khmer", km: "ខ្មែរ" }, km: true },
            ] as const
          ).map((o) => {
            const on = locale === o.v
            return (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pickLocale(o.v)}
                className={cn(
                  "flex press items-center justify-between rounded-[18px] border p-4 text-left transition-colors duration-standard outline-none focus-visible:shadow-focus",
                  on ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
                )}
              >
                <span>
                  <span lang={"km" in o ? "km" : "en"} className={cn("block text-title-m", "km" in o && "font-khmer")}>
                    {o.title}
                  </span>
                  <span className="block text-caption text-faint">{t(o.sub)}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-5 rounded-full border-2 transition-[border-width,border-color] duration-standard ease-spring",
                    on ? "border-[6px] border-primary" : "border-line-strong",
                  )}
                />
              </button>
            )
          })}
        </div>
      </SettingsCard>

      <SettingsCard
        title={{ en: "Theme", km: "រចនាប័ទ្ម" }}
        description={{ en: "Dark mode is easier on the eyes at night", km: "របៀបងងឹតស្រួលភ្នែកពេលយប់" }}
      >
        <div role="radiogroup" aria-label={t({ en: "Theme", km: "រចនាប័ទ្ម" })} className="grid grid-cols-3 gap-3">
          {(
            [
              { v: "light", label: { en: "Light", km: "ភ្លឺ" }, icon: Sun, preview: "bg-[#f4f0fc]", bar: "bg-white" },
              { v: "dark", label: { en: "Dark", km: "ងងឹត" }, icon: Moon, preview: "bg-[#0d0620]", bar: "bg-[#170b2e]" },
              {
                v: "system",
                label: { en: "System", km: "ប្រព័ន្ធ" },
                icon: Monitor,
                preview: "bg-[linear-gradient(90deg,#f4f0fc_50%,#0d0620_50%)]",
                bar: "bg-white/70",
              },
            ] as const
          ).map((o) => {
            const on = current === o.v
            return (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pickTheme(o.v)}
                className={cn(
                  "press rounded-[18px] border p-2 text-left transition-colors duration-standard outline-none focus-visible:shadow-focus",
                  on ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
                )}
              >
                <span className={cn("flex h-20 flex-col gap-1.5 rounded-[12px] p-2.5", o.preview)} aria-hidden="true">
                  <span className={cn("h-3 w-2/3 rounded-full", o.bar)} />
                  <span className={cn("h-3 w-1/2 rounded-full", o.bar)} />
                </span>
                <span className="mt-2 flex items-center gap-1.5 px-1 text-label-m" lang={locale}>
                  <o.icon className="size-4" aria-hidden="true" /> {t(o.label)}
                </span>
              </button>
            )
          })}
        </div>
      </SettingsCard>

      <SettingsCard title={{ en: "Data", km: "ទិន្នន័យ" }}>
        <ToggleRow
          icon={<WifiOff />}
          title={t({ en: "Data saver", km: "សន្សំទិន្នន័យ" })}
          description={t({
            en: "Lower-quality video and no autoplay on mobile data",
            km: "វីដេអូគុណភាពទាប និងមិនចាក់ស្វ័យប្រវត្តិ",
          })}
          checked={me.settings.dataSaver}
          onChange={(v) => void save({ dataSaver: v })}
        />
      </SettingsCard>
    </SettingsPage>
  )
}
