"use client"

import { ChevronDown, Globe, Lock, Star, Users } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/lib/i18n/locale"
import type { Visibility } from "@/types/api"

import { VISIBILITY_LABEL } from "./post-utils"

export const VISIBILITY_ICON: Record<Visibility, typeof Globe> = {
  public: Globe,
  followers: Users,
  close_friends: Star,
  private: Lock,
}

const ORDER: Visibility[] = ["public", "followers", "close_friends", "private"]

/** Audience pill + menu (Public / Followers / Close friends / Only me). */
export function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  const { t, locale } = useLocale()
  const Icon = VISIBILITY_ICON[value]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 press items-center gap-1.5 rounded-full bg-subtle px-3 text-label-m text-foreground outline-none hover:bg-pressed focus-visible:shadow-focus"
        >
          <Icon className="size-4" aria-hidden="true" />
          <span lang={locale}>{t(VISIBILITY_LABEL[value])}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as Visibility)}>
          {ORDER.map((v) => {
            const I = VISIBILITY_ICON[v]
            return (
              <DropdownMenuRadioItem key={v} value={v}>
                <I className="size-4" /> <span lang={locale}>{t(VISIBILITY_LABEL[v])}</span>
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
