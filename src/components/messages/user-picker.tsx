"use client"

/** People search (GET /search?type=users) with single or multi select — new chat, new group, add members. */
import { useEffect, useState } from "react"
import { Check, Loader2, Search, X } from "lucide-react"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { PeopleRowsSkeleton } from "./page-skeletons"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { UserSummaryResponse } from "@/types/api"

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

export function UserPicker({
  selected,
  onToggle,
  multiple,
  exclude = [],
  max,
  autoFocus,
  idle,
}: {
  selected: UserSummaryResponse[]
  onToggle: (u: UserSummaryResponse) => void
  multiple?: boolean
  /** ids that can't be picked (already members, me) */
  exclude?: string[]
  max?: number
  autoFocus?: boolean
  /** Shown while the search box is empty (e.g. recent chats + people you follow) */
  idle?: React.ReactNode
}) {
  const { t } = useLocale()
  const [q, setQ] = useState("")
  const query = useDebounced(q.trim())
  const list = useCursorList(query ? ["chat-user-search", query] : null, (cursor) =>
    api.search(query, "users", { cursor, limit: 20 }),
  )
  const items = list.items.filter((u) => !exclude.includes(u.id))
  const full = !!max && selected.length >= max

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
        <Search className="size-5 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">{t({ en: "Search people", km: "ស្វែងរកមនុស្ស" })}</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus={autoFocus}
          placeholder={t({ en: "Search people", km: "ស្វែងរកមនុស្ស" })}
          className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
        />
        {list.isValidating && query && <Loader2 className="size-4 animate-spin text-faint" aria-hidden="true" />}
      </label>

      {multiple && selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t({ en: "Selected", km: "បានជ្រើស" })}>
          {selected.map((u) => (
            <li key={u.id} className="animate-scale-in">
              <button
                type="button"
                onClick={() => onToggle(u)}
                className="flex h-8 press items-center gap-1.5 rounded-full bg-brand-soft pr-2 pl-1 text-label-s text-on-soft outline-none focus-visible:shadow-focus"
                aria-label={t({ en: `Remove ${u.displayName}`, km: `ដក ${u.displayName}` })}
              >
                <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={24} />
                {u.displayName}
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="-mx-2 max-h-[46dvh] min-h-[160px] overflow-y-auto px-2">
        {!query ? (
          (idle ?? (
            <p className="px-2 py-8 text-center text-body-s text-faint">
              {t({ en: "Type a name or username.", km: "វាយឈ្មោះ ឬឈ្មោះអ្នកប្រើ។" })}
            </p>
          ))
        ) : list.isLoading ? (
          <PeopleRowsSkeleton count={4} />
        ) : list.error && items.length === 0 ? (
          <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
        ) : items.length === 0 ? (
          <p className="px-2 py-8 text-center text-body-s text-faint">
            {t({ en: "No one found.", km: "រកមិនឃើញនរណាម្នាក់ទេ។" })}
          </p>
        ) : (
          <ul className="flex flex-col">
            {items.map((u) => {
              const on = selected.some((s) => s.id === u.id)
              return (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={!on && full}
                    onClick={() => onToggle(u)}
                    aria-pressed={multiple ? on : undefined}
                    className="flex w-full items-center gap-3 rounded-[16px] px-2 py-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus disabled:opacity-50"
                  >
                    <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-title-s">{u.displayName}</span>
                      <span className="block truncate text-caption text-faint">@{u.username}</span>
                    </span>
                    {multiple && (
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full border-2 transition-colors duration-micro",
                          on ? "border-primary bg-primary text-white" : "border-line-default",
                        )}
                      >
                        {on && <Check className="size-3.5 animate-pop" strokeWidth={3} />}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {query && <ListFooter list={list} skeleton={<PeopleRowsSkeleton count={1} />} />}
      </div>
    </div>
  )
}

/** Recent chats + people you follow, for the empty search state of "New message". */
export function SuggestedPeople({
  onPick,
  exclude = [],
}: {
  onPick: (u: UserSummaryResponse) => void
  exclude?: string[]
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const inbox = useCursorList(keys.conversations("inbox"), (cursor) =>
    api.conversations.list("inbox", { cursor, limit: 20 }),
  )
  const following = useCursorList(me ? keys.following(me.id) : null, (cursor) =>
    api.users.following(me!.id, { cursor, limit: 20 }),
  )
  const seen = new Set(exclude)
  const recent = inbox.items
    .flatMap((c) =>
      c.type === "regular" && c.otherUser && !seen.has(c.otherUser.id) ? (seen.add(c.otherUser.id), [c.otherUser]) : [],
    )
    .slice(0, 8)
  const follows = following.items.filter((u) => !seen.has(u.id) && (seen.add(u.id), true))
  // Newcomers have neither: fall back to suggested people (same key as the rail → one request)
  const short = !inbox.isLoading && !following.isLoading && recent.length + follows.length < 6
  const suggested = useApi(me && short ? ["users-suggested", 12] : null, () => api.users.suggested(12), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  const suggestions = (suggested.data?.items ?? [])
    .map((s) => s.user)
    .filter((u) => u.id !== me?.id && !seen.has(u.id) && (seen.add(u.id), true))
    .slice(0, 8)

  if (inbox.isLoading || following.isLoading || (short && suggested.isLoading)) return <PeopleRowsSkeleton />
  if (recent.length === 0 && follows.length === 0 && suggestions.length === 0) {
    return (
      <p className="px-2 py-8 text-center text-body-s text-faint">
        {t({ en: "Type a name or username.", km: "វាយឈ្មោះ ឬឈ្មោះអ្នកប្រើ។" })}
      </p>
    )
  }
  const section = (title: string, people: UserSummaryResponse[]) =>
    people.length > 0 && (
      <section className="animate-fade-in">
        <h3
          lang={locale}
          className={cn("px-2 pt-2 pb-1 text-overline text-muted-foreground", locale === "en" && "uppercase")}
        >
          {title}
        </h3>
        <ul className="flex flex-col">
          {people.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onPick(u)}
                className="flex w-full items-center gap-3 rounded-[16px] px-2 py-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
              >
                <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-title-s">{u.displayName}</span>
                  <span className="block truncate text-caption text-faint">@{u.username}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  return (
    <div className="flex flex-col gap-2">
      {section(t({ en: "Recent chats", km: "ការជជែកថ្មីៗ" }), recent)}
      {section(t({ en: "People you follow", km: "មនុស្សដែលអ្នកតាមដាន" }), follows)}
      {following.hasMore && <ListFooter list={following} skeleton={<PeopleRowsSkeleton count={1} />} />}
      {section(t({ en: "Suggested", km: "ណែនាំ" }), suggestions)}
    </div>
  )
}
