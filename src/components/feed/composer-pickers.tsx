"use client"

/**
 * Pickers used by the create form: tag people (GET /search?type=users), place (GET /places?q=)
 * and sound (GET /sounds?q=). Each searches as you type (debounced) and shows a calm empty/error line.
 */
import { useState } from "react"
import { Check, Loader2, MapPin, Music, Pause, Play, Search, UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { api, errorMessage } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { duration } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { PlaceResponse, SoundResponse, UserSummaryResponse } from "@/types/api"

import { useDebounced } from "./feed-cache"

function PickerShell({
  icon,
  label,
  active,
  children,
  placeholder,
  query,
  onQuery,
}: {
  icon: React.ReactNode
  label: string
  active?: boolean
  children: React.ReactNode
  placeholder: string
  query: string
  onQuery: (q: string) => void
}) {
  const { locale } = useLocale()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          lang={locale}
          className={cn(
            "flex h-9 shrink-0 press items-center gap-1.5 rounded-full border px-3 text-label-m transition-colors outline-none focus-visible:shadow-focus",
            active
              ? "border-primary bg-brand-soft text-on-soft"
              : "border-line-default text-muted-foreground hover:bg-subtle",
          )}
        >
          {icon}
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(340px,calc(100vw-2rem))] p-2">
        <label className="flex h-10 items-center gap-2 rounded-full bg-subtle px-3 focus-within:shadow-focus">
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
          />
        </label>
        <div className="mt-2 max-h-72 overflow-y-auto">{children}</div>
      </PopoverContent>
    </Popover>
  )
}

function Status({
  loading,
  error,
  empty,
  emptyText,
}: {
  loading: boolean
  error: unknown
  empty: boolean
  emptyText: Copy
}) {
  const { t, locale } = useLocale()
  if (loading)
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="size-5 animate-spin text-faint" />
      </div>
    )
  if (error)
    return (
      <p lang={locale} className="px-3 py-4 text-center text-body-s text-danger">
        {errorMessage(error, locale)}
      </p>
    )
  if (empty)
    return (
      <p lang={locale} className="px-3 py-4 text-center text-body-s text-muted-foreground">
        {t(emptyText)}
      </p>
    )
  return null
}

export function TagPeoplePicker({
  value,
  onChange,
}: {
  value: UserSummaryResponse[]
  onChange: (users: UserSummaryResponse[]) => void
}) {
  const { t } = useLocale()
  const [query, setQuery] = useState("")
  const q = useDebounced(query.trim(), 300)
  const res = useApi(q.length >= 1 ? ["compose-users", q] : null, () => api.search(q, "users", { limit: 10 }))
  const items = res.data?.items ?? []
  const toggle = (u: UserSummaryResponse) =>
    onChange(value.some((x) => x.id === u.id) ? value.filter((x) => x.id !== u.id) : [...value, u])
  return (
    <PickerShell
      icon={<UserPlus className="size-4" />}
      label={
        value.length
          ? t({ en: `${value.length} tagged`, km: `បានដាក់ស្លាក ${value.length}` })
          : t({ en: "Tag people", km: "ដាក់ស្លាកមនុស្ស" })
      }
      active={value.length > 0}
      placeholder={t({ en: "Search people", km: "ស្វែងរកមនុស្ស" })}
      query={query}
      onQuery={setQuery}
    >
      {q.length === 0 && value.length === 0 ? (
        <p className="px-3 py-4 text-center text-body-s text-muted-foreground">
          {t({ en: "Type a name or @username", km: "វាយឈ្មោះ ឬ @username" })}
        </p>
      ) : (
        <ul className="flex flex-col">
          {[...value.filter((v) => !items.some((i) => i.id === v.id)), ...items].map((u) => {
            const on = value.some((x) => x.id === u.id)
            return (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => toggle(u)}
                  aria-pressed={on}
                  className="flex w-full items-center gap-3 rounded-[14px] p-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-title-s">{u.displayName}</span>
                    <span className="block truncate text-caption text-faint">@{u.username}</span>
                  </span>
                  {on && <Check className="size-4 animate-pop text-primary" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {q.length > 0 && (
        <Status
          loading={res.isLoading}
          error={res.error}
          empty={!res.isLoading && items.length === 0}
          emptyText={{ en: "No one found", km: "រកមិនឃើញនរណាម្នាក់" }}
        />
      )}
    </PickerShell>
  )
}

export const placeName = (p: PlaceResponse, locale: "en" | "km") => (locale === "km" && p.nameKm) || p.nameEn

export function PlacePicker({
  value,
  onChange,
}: {
  value: PlaceResponse | null
  onChange: (p: PlaceResponse | null) => void
}) {
  const { t, locale } = useLocale()
  const [query, setQuery] = useState("")
  const q = useDebounced(query.trim(), 250)
  const search = useApi(q ? ["compose-places", q] : null, () => api.places.search(q))
  const popular = useApi(q ? null : keys.popularPlaces, () => api.places.popular())
  const res = q ? search : popular
  const items = res.data ?? []
  return (
    <PickerShell
      icon={<MapPin className="size-4" />}
      label={value ? placeName(value, locale) : t({ en: "Add place", km: "បន្ថែមទីកន្លែង" })}
      active={!!value}
      placeholder={t({ en: "Search places in Cambodia", km: "ស្វែងរកទីកន្លែងក្នុងកម្ពុជា" })}
      query={query}
      onQuery={setQuery}
    >
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mb-1 w-full rounded-[14px] px-3 py-2 text-left text-label-m text-danger hover:bg-subtle"
        >
          {t({ en: "Remove place", km: "ដកទីកន្លែងចេញ" })}
        </button>
      )}
      <ul className="flex flex-col">
        {items.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onChange(p)}
              aria-pressed={value?.id === p.id}
              className="flex w-full items-center gap-3 rounded-[14px] p-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle">
                <MapPin className="size-4 text-brand-text" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-title-s">{p.nameEn}</span>
                {p.nameKm && (
                  <span lang="km" className="block truncate font-khmer text-caption text-faint">
                    {p.nameKm}
                  </span>
                )}
              </span>
              {value?.id === p.id && <Check className="size-4 animate-pop text-primary" />}
            </button>
          </li>
        ))}
      </ul>
      <Status
        loading={res.isLoading}
        error={res.error}
        empty={!res.isLoading && items.length === 0}
        emptyText={{ en: "No places found", km: "រកមិនឃើញទីកន្លែង" }}
      />
    </PickerShell>
  )
}

export function SoundPicker({
  value,
  onChange,
}: {
  value: SoundResponse | null
  onChange: (s: SoundResponse | null) => void
}) {
  const { t } = useLocale()
  const [query, setQuery] = useState("")
  const [playing, setPlaying] = useState<string | null>(null)
  const q = useDebounced(query.trim(), 250)
  const res = useApi(["compose-sounds", q], () => api.sounds.search(q || undefined))
  const items = res.data ?? []
  return (
    <PickerShell
      icon={<Music className="size-4" />}
      label={value ? value.title : t({ en: "Add sound", km: "បន្ថែមសំឡេង" })}
      active={!!value}
      placeholder={t({ en: "Search sounds", km: "ស្វែងរកសំឡេង" })}
      query={query}
      onQuery={setQuery}
    >
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="mb-1 w-full rounded-[14px] px-3 py-2 text-left text-label-m text-danger hover:bg-subtle"
        >
          {t({ en: "Remove sound", km: "ដកសំឡេងចេញ" })}
        </button>
      )}
      <ul className="flex flex-col">
        {items.map((s) => (
          <li key={s.id} className="flex items-center gap-1">
            <button
              type="button"
              disabled={!s.audioUrl}
              aria-label={playing === s.id ? t({ en: "Stop preview", km: "បញ្ឈប់" }) : t({ en: "Preview", km: "ស្តាប់" })}
              onClick={() => setPlaying((p) => (p === s.id ? null : s.id))}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-on-soft outline-none focus-visible:shadow-focus disabled:opacity-40"
            >
              {playing === s.id ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
            </button>
            {playing === s.id && s.audioUrl && (
              <audio src={s.audioUrl} autoPlay onEnded={() => setPlaying(null)} className="hidden" />
            )}
            <button
              type="button"
              onClick={() => onChange(s)}
              aria-pressed={value?.id === s.id}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] p-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-title-s">{s.title}</span>
                <span className="block truncate text-caption text-faint">
                  {[s.artistName, s.durationMs ? duration(s.durationMs) : null].filter(Boolean).join(" · ")}
                </span>
              </span>
              {value?.id === s.id && <Check className="size-4 animate-pop text-primary" />}
            </button>
          </li>
        ))}
      </ul>
      <Status
        loading={res.isLoading}
        error={res.error}
        empty={!res.isLoading && items.length === 0}
        emptyText={{ en: "No sounds found", km: "រកមិនឃើញសំឡេង" }}
      />
    </PickerShell>
  )
}
