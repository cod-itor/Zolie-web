"use client"

import { useState } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { useHydrated } from "@/hooks/use-hydrated"
import { cn } from "@/lib/utils"

/** Language & theme pickers (Figma: Settings · Language & theme). */
export function Appearance() {
  const { theme, setTheme } = useTheme()
  const mounted = useHydrated() // theme is only known in the browser
  const [lang, setLang] = useState("en")
  return (
    <>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 className="text-title-m">Language</h2>
        <p className="text-caption text-faint">
          Menus and buttons. Posts always show in the language they were written in.
        </p>
        <div role="radiogroup" aria-label="Language" className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { v: "en", t: "English", s: "Default" },
            { v: "km", t: "ភាសាខ្មែរ", s: "Khmer", km: true },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={lang === o.v}
              onClick={() => (setLang(o.v), toast.success(o.v === "km" ? "ភាសាខ្មែរ selected" : "English selected"))}
              className={cn(
                "flex items-center justify-between rounded-[18px] border p-4 text-left outline-none focus-visible:shadow-focus",
                lang === o.v ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
              )}
            >
              <span>
                <span lang={o.km ? "km" : undefined} className={cn("block text-title-m", o.km && "font-khmer")}>
                  {o.t}
                </span>
                <span className="block text-caption text-faint">{o.s}</span>
              </span>
              <span
                className={cn(
                  "size-5 rounded-full border-2",
                  lang === o.v ? "border-[6px] border-primary" : "border-line-strong",
                )}
              />
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 className="text-title-m">Theme</h2>
        <p className="text-caption text-faint">Dark mode is easier on the eyes at night</p>
        <div role="radiogroup" aria-label="Theme" className="mt-4 grid grid-cols-3 gap-3">
          {[
            { v: "light", t: "Light", icon: Sun, preview: "bg-[#f4f0fc]", bar: "bg-white" },
            { v: "dark", t: "Dark", icon: Moon, preview: "bg-[#0d0620]", bar: "bg-[#170b2e]" },
            {
              v: "system",
              t: "System",
              icon: Monitor,
              preview: "bg-[linear-gradient(90deg,#f4f0fc_50%,#0d0620_50%)]",
              bar: "bg-white/70",
            },
          ].map((o) => {
            const on = mounted && theme === o.v
            return (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setTheme(o.v)}
                className={cn(
                  "rounded-[18px] border p-2 text-left outline-none focus-visible:shadow-focus",
                  on ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
                )}
              >
                <span className={cn("flex h-20 flex-col gap-1.5 rounded-[12px] p-2.5", o.preview)} aria-hidden="true">
                  <span className={cn("h-3 w-2/3 rounded-full", o.bar)} />
                  <span className={cn("h-3 w-1/2 rounded-full", o.bar)} />
                </span>
                <span className="mt-2 flex items-center gap-1.5 px-1 text-label-m">
                  <o.icon className="size-4" /> {o.t}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}
