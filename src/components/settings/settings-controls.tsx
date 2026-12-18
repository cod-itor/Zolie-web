"use client"

import { useId, useState } from "react"

import { Switch } from "@/components/ui/switch"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { SETTINGS_ROW } from "./settings-shell"
import { RowIcon } from "./settings-ui"

/** Row with a switch (controlled; the caller saves). */
export function ToggleRow({
  icon,
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  const { locale } = useLocale()
  // Flip instantly on tap; the saved value (prop) wins whenever it changes
  const [local, setLocal] = useState(checked)
  const [prev, setPrev] = useState(checked)
  if (prev !== checked) {
    setPrev(checked)
    setLocal(checked)
  }
  return (
    <div className={SETTINGS_ROW} lang={locale}>
      {icon && <RowIcon icon={icon} />}
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-title-s">{title}</span>
        {description && <span className="block text-caption text-faint">{description}</span>}
      </label>
      <Switch
        id={id}
        checked={local}
        disabled={disabled}
        onCheckedChange={(v) => {
          setLocal(v)
          onChange(v)
        }}
      />
    </div>
  )
}

/** Segmented choice with a sliding indicator (transform only). Arrow keys move between options. */
export function SegmentRow<V extends string>({
  title,
  description,
  options,
  value,
  onChange,
  disabled,
}: {
  title: string
  description?: string
  options: { value: V; label: string }[]
  value: V
  onChange: (v: V) => void
  disabled?: boolean
}) {
  const { locale } = useLocale()
  const [local, setLocal] = useState(value)
  const [prev, setPrev] = useState(value)
  if (prev !== value) {
    setPrev(value)
    setLocal(value)
  }
  const pick = (v: V) => {
    setLocal(v)
    onChange(v)
  }
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === local),
  )
  const n = options.length
  return (
    <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center" lang={locale}>
      <div className="min-w-0 flex-1">
        <p className="text-title-s">{title}</p>
        {description && <p className="text-caption text-faint">{description}</p>}
      </div>
      <div
        role="radiogroup"
        aria-label={title}
        className="relative grid self-start rounded-full bg-subtle p-1"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        onKeyDown={(e) => {
          if (disabled) return
          const d =
            e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
          if (!d) return
          e.preventDefault()
          const next = options[(index + d + n) % n]
          pick(next.value)
          e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[(index + d + n) % n]?.focus()
        }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 rounded-full bg-surface shadow-xs transition-transform duration-standard ease-enter"
          style={{ width: `calc((100% - 8px) / ${n})`, transform: `translateX(${index * 100}%)` }}
        />
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={local === o.value}
            tabIndex={local === o.value ? 0 : -1}
            disabled={disabled}
            onClick={() => local !== o.value && pick(o.value)}
            className={cn(
              "relative h-8 rounded-full px-3.5 text-label-s whitespace-nowrap transition-colors duration-micro outline-none focus-visible:shadow-focus",
              local === o.value ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
