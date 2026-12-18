"use client"

/**
 * Blocked accounts (GET /me/blocks, DELETE /users/{id}/block) and
 * close friends (GET /me/close-friends, PUT/DELETE /me/close-friends/{id}; candidates from your followers
 * or GET /search?type=users). Optimistic, rows collapse out / pop in.
 */
import { useDeferredValue, useState } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Ban, Search, Star } from "lucide-react"

import { warmProfile } from "@/components/profile/followers-list"
import { accountKeys, filterPeople, firstName } from "@/components/profile/profile-utils"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi, useCursorList, type CursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { UserSummaryResponse } from "@/types/api"

import { SettingsCard, SettingsPage } from "./settings-ui"
import { PersonRowSkeleton } from "@/components/profile/page-skeletons"
import { useEntrance } from "@/components/profile/use-entrance"

function PersonRow({
  u,
  style,
  collapsed,
  action,
}: {
  u: UserSummaryResponse
  style?: React.CSSProperties
  collapsed?: boolean
  action: React.ReactNode
}) {
  return (
    <li
      style={style}
      data-collapsed={collapsed ? "true" : undefined}
      className={cn("collapsible", style && "animate-enter stagger")}
    >
      <div className="flex min-h-0 items-center gap-3 overflow-hidden py-2">
        <Link
          href={`/u/${u.username}`}
          onMouseEnter={() => warmProfile(u.username)}
          onFocus={() => warmProfile(u.username)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
        >
          <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-s">{u.displayName}</span>
            <span className="block truncate text-caption text-faint">@{u.username}</span>
          </span>
        </Link>
        {action}
      </div>
    </li>
  )
}

function RowsSkeleton({ n = 4 }: { n?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-1">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-1/2 rounded-full" />
            <Skeleton className="h-3 w-1/3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Remove someone from a list with a collapse, rolled back on failure. */
function useRemover(list: CursorList<UserSummaryResponse>) {
  const [leaving, setLeaving] = useState<string[]>([])
  const { locale } = useLocale()
  const remove = async (u: UserSummaryResponse, request: () => Promise<unknown>, failMessage: string) => {
    const before = list.items
    await optimistic({
      apply: () => {
        setLeaving((l) => [...l, u.id])
        setTimeout(() => list.update((items) => items.filter((x) => x.id !== u.id)), 220)
      },
      rollback: () => {
        setLeaving((l) => l.filter((x) => x !== u.id))
        list.update(() => before)
      },
      request,
      failMessage,
      locale,
    })
  }
  return { leaving, remove }
}

export function BlockedAccounts() {
  const { t } = useLocale()
  const { mutate } = useSWRConfig()
  const list = useCursorList(accountKeys.blocks, (cursor) => api.me.blocks({ cursor, limit: 30 }))
  const firstLoad = useEntrance(!list.isLoading && list.items.length > 0, list.items.length > 0)
  const { leaving, remove } = useRemover(list)

  return (
    <SettingsPage title={{ en: "Blocked accounts", km: "គណនីដែលបានបិទបាំង" }} backHref="/settings/privacy">
      <SettingsCard
        description={{
          en: "They can’t find your profile, see your posts or message you. They aren’t told.",
          km: "គេមិនអាចរកប្រវត្តិរូប មើលការបង្ហោះ ឬផ្ញើសារមកអ្នកបានទេ។ គេមិនត្រូវបានជូនដំណឹងទេ។",
        }}
      >
        <div className="mt-3">
          {list.isLoading ? (
            <RowsSkeleton />
          ) : list.error && list.items.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
          ) : list.items.length === 0 ? (
            <EmptyState
              className="animate-fade-in py-8"
              icon={<Ban />}
              title={t({ en: "No one is blocked", km: "គ្មាននរណាត្រូវបានបិទបាំង" })}
              description={t({
                en: "Block someone from the ⋯ menu on their profile.",
                km: "បិទបាំងនរណាម្នាក់ពីម៉ឺនុយ ⋯ លើប្រវត្តិរូបរបស់គេ។",
              })}
            />
          ) : (
            <ul className="flex flex-col">
              {list.items.map((u, i) => (
                <PersonRow
                  key={u.id}
                  u={u}
                  style={staggerStyle(i, firstLoad)}
                  collapsed={leaving.includes(u.id)}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      className="press"
                      onClick={() =>
                        void remove(
                          u,
                          async () => {
                            await api.users.unblock(u.id)
                            void mutate(keys.profile(u.username))
                          },
                          t({ en: `Couldn’t unblock ${firstName(u.displayName)}`, km: "មិនអាចឈប់បិទបាំងបានទេ" }),
                        )
                      }
                    >
                      {t({ en: "Unblock", km: "ឈប់បិទបាំង" })}
                    </Button>
                  }
                />
              ))}
            </ul>
          )}
          <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
        </div>
      </SettingsCard>
    </SettingsPage>
  )
}

export function CloseFriends() {
  const { t, locale } = useLocale()
  const me = useMe()
  const list = useCursorList(accountKeys.closeFriends, (cursor) => api.me.closeFriends({ cursor, limit: 50 }))
  const firstLoad = useEntrance(!list.isLoading && list.items.length > 0, list.items.length > 0)
  const { leaving, remove } = useRemover(list)
  const [q, setQ] = useState("")
  const query = useDeferredValue(q.trim())
  const followers = useCursorList(keys.followers(me.id), (cursor) => api.users.followers(me.id, { cursor, limit: 30 }))
  const search = useApi(query.length >= 2 ? ["close-friend-search", query] : null, () =>
    api.search(query, "users", { limit: 20 }),
  )
  const ids = new Set(list.items.map((u) => u.id))
  const candidates = (query.length >= 2 ? (search.data?.items ?? []) : filterPeople(followers.items, q)).filter(
    (u) => u.id !== me.id && !ids.has(u.id),
  )

  async function add(u: UserSummaryResponse) {
    await optimistic({
      apply: () => list.update((items) => [u, ...items.filter((x) => x.id !== u.id)]),
      rollback: () => list.update((items) => items.filter((x) => x.id !== u.id)),
      request: () => api.me.addCloseFriend(u.id),
      failMessage: t({ en: `Couldn’t add ${firstName(u.displayName)}`, km: "មិនអាចបន្ថែមបានទេ" }),
      locale,
    })
  }

  return (
    <SettingsPage title={{ en: "Close friends", km: "មិត្តជិតស្និទ្ធ" }} backHref="/settings/privacy">
      <SettingsCard
        title={{ en: "Your list", km: "បញ្ជីរបស់អ្នក" }}
        description={{
          en: "Only these people see stories you share to Close friends. They aren’t told when you add or remove them.",
          km: "មានតែមនុស្សទាំងនេះទេ ដែលឃើញរឿងដែលអ្នកចែករំលែកទៅមិត្តជិតស្និទ្ធ។ គេមិនត្រូវបានជូនដំណឹងទេ។",
        }}
      >
        {list.isLoading ? (
          <RowsSkeleton n={3} />
        ) : list.error && list.items.length === 0 ? (
          <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
        ) : list.items.length === 0 ? (
          <p className="py-6 text-center text-body-m text-muted-foreground">
            {t({ en: "No one yet — add people below.", km: "មិនទាន់មាន — បន្ថែមមនុស្សខាងក្រោម។" })}
          </p>
        ) : (
          <ul className="flex flex-col">
            {list.items.map((u, i) => (
              <PersonRow
                key={u.id}
                u={u}
                style={staggerStyle(i, firstLoad)}
                collapsed={leaving.includes(u.id)}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    className="press"
                    onClick={() =>
                      void remove(
                        u,
                        () => api.me.removeCloseFriend(u.id),
                        t({ en: `Couldn’t remove ${firstName(u.displayName)}`, km: "មិនអាចដកចេញបានទេ" }),
                      )
                    }
                  >
                    <Star className="fill-current text-success" /> {t({ en: "Remove", km: "ដកចេញ" })}
                  </Button>
                }
              />
            ))}
          </ul>
        )}
        <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
      </SettingsCard>

      <SettingsCard title={{ en: "Add people", km: "បន្ថែមមនុស្ស" }}>
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
          <Search className="size-5 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t({ en: "Search people", km: "ស្វែងរកមនុស្ស" })}</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t({ en: "Search your followers or anyone", km: "ស្វែងរកអ្នកតាមដាន ឬនរណាម្នាក់" })}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none"
          />
        </label>
        <p className="mt-2 text-caption text-faint">
          {query.length >= 2
            ? t({ en: "Search results", km: "លទ្ធផលស្វែងរក" })
            : t({ en: "Your followers", km: "អ្នកតាមដានរបស់អ្នក" })}
        </p>
        {(query.length >= 2 ? search.isLoading : followers.isLoading) ? (
          <RowsSkeleton n={3} />
        ) : candidates.length === 0 ? (
          <p className="py-6 text-center text-body-m text-muted-foreground">
            {t({ en: "No one to add here.", km: "គ្មាននរណាត្រូវបន្ថែមទេ។" })}
          </p>
        ) : (
          <ul className="flex flex-col">
            {candidates.map((u) => (
              <PersonRow
                key={u.id}
                u={u}
                action={
                  <Button variant="outline" size="sm" className="press" onClick={() => void add(u)}>
                    <Star /> {t({ en: "Add", km: "បន្ថែម" })}
                  </Button>
                }
              />
            ))}
          </ul>
        )}
        {query.length < 2 && <ListFooter list={followers} skeleton={<PersonRowSkeleton />} />}
      </SettingsCard>
    </SettingsPage>
  )
}
