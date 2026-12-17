"use client"

import { useId, useState } from "react"
import { toast } from "sonner"

import { Switch } from "@/components/ui/switch"
import { updateSettings } from "@/lib/api/mutations"
import { cn } from "@/lib/utils"

import { RowIcon } from "./settings-ui"

/** Row with a switch that saves on change */
export function ToggleRow({
  icon,
  title,
  description,
  defaultChecked,
  settingKey,
}: {
  icon?: React.ReactNode
  title: string
  description?: string
  defaultChecked?: boolean
  settingKey: string
}) {
  const id = useId()
  const [on, setOn] = useState(!!defaultChecked)
  return (
    <div className="flex items-center gap-3 py-2.5">
      {icon && <RowIcon icon={icon} />}
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-title-s">{title}</span>
        {description && <span className="block text-caption text-faint">{description}</span>}
      </label>
      <Switch
        id={id}
        checked={on}
        onCheckedChange={(v) => {
          setOn(v)
          void updateSettings({ [settingKey]: v })
          toast.success(`${title} ${v ? "on" : "off"}`)
        }}
      />
    </div>
  )
}

export function SegmentRow({
  title,
  description,
  options,
  defaultValue,
  settingKey,
}: {
  title: string
  description?: string
  options: string[]
  defaultValue: string
  settingKey: string
}) {
  const [value, setValue] = useState(defaultValue)
  return (
    <div className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-title-s">{title}</p>
        {description && <p className="text-caption text-faint">{description}</p>}
      </div>
      <div role="radiogroup" aria-label={title} className="flex self-start rounded-full bg-subtle p-1">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => {
              setValue(o)
              void updateSettings({ [settingKey]: o })
            }}
            className={cn(
              "h-8 rounded-full px-3.5 text-label-s outline-none focus-visible:shadow-focus",
              value === o ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}
