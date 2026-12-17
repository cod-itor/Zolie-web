"use client"

/**
 * Followers & following (Figma: Followers & following).
 *   GET /users/{username} (keys.profile) → id + counts
 *   GET /users/{id}/followers | /following (cursor, infinite scroll)
 *   DELETE /me/followers/{id} (own followers: "Remove", optimistic, row collapses)
 *
 * UserSummaryResponse has no follow status, so a Follow button is shown only where the status is known
 * (your own "Following" list → "following"); other rows link to the profile (prefetched on hover).
 */
import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useSWRConfig } from "swr"
import { Search, Users } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ProfileResponse, UserSummaryResponse } from "@/types/api"

import { FollowButton } from "./follow-button"
import { filterPeople, firstName } from "./profile-utils"

type Tab = "followers" | "following"

/** Hover/focus → warm the profile page's cache. */
export const warmProfile = (username: string) => prefetch(keys.profile(username), () => api.users.profile(username))

export function FollowersList({ username }: { username: string }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const sp = useSearchParams()
  const tab: Tab = sp.get("tab") === "following" ? "following" : "followers"
  const [q, setQ] = useState("")
  const profile = useApi(keys.profile(username), () => api.users.profile(username))
  const p = profile.data

  if (profile.isLoading && !p) return <ListSkeleton header />
  if (!p) return <InlineError error={profile.error} onRetry={() => void profile.mutate()} />

  const setTab = (next: Tab) =>
    router.replace(next === "followers" ? `/u/${username}/followers` : `/u/${username}/followers?tab=following`, {
      scroll: false,
    })

  return (
    <section className="animate-fade-in rounded-[28px] border border-line bg-surface p-5">
      <h1 className="mb-4 hidden text-title-l md:block">
        <Link href={`/u/${p.username}`} className="hover:underline">
          @{p.username}
        </Link>
      </h1>
      <SegmentedTabs<Tab>
        ariaLabel={t({ en: "Followers and following", km: "អ្នកតាមដាន និងកំពុងតាមដាន" })}
        variant="underline"
        stretch
        value={tab}
        onChange={setTab}
        items={[
          {
            id: "followers",
            lang: locale,
            label: t({
              en: `${fullNumber(p.followerCount)} ${p.followerCount === 1 ? "follower" : "followers"}`,
              km: `អ្នកតាមដាន ${fullNumber(p.followerCount)}`,
            }),
          },
          {
            id: "following",
            lang: locale,
            label: t({
              en: `${fullNumber(p.followingCount)} following`,
              km: `កំពុងតាមដាន ${fullNumber(p.followingCount)}`,
            }),
          },
        ]}
      />
      {!p.canView ? (
        <p className="py-10 text-center text-body-m text-muted-foreground" lang={locale}>
          {t({ en: "This account is private.", km: "គណនីនេះជាឯកជន។" })}
        </p>
      ) : (
        <>
          <label className="mt-4 flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
            <Search className="size-5 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">{t({ en: "Search this list", km: "ស្វែងរក" })}</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t({ en: "Search", km: "ស្វែងរក" })}
              className="min-w-0 flex-1 bg-transparent text-body-m outline-none"
            />
          </label>
          <People key={tab} profile={p} tab={tab} q={q} />
        </>
      )}
    </section>
  )
}

function People({ profile, tab, q }: { profile: ProfileResponse; tab: Tab; q: string }) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const key = tab === "followers" ? keys.followers(profile.id) : keys.following(profile.id)
  const list = useCursorList(key, (cursor) =>
    tab === "followers"
      ? api.users.followers(profile.id, { cursor, limit: 30 })
      : api.users.following(profile.id, { cursor, limit: 30 }),
  )
  const [leaving, setLeaving] = useState<string[]>([])
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const shown = filterPeople(list.items, q)

  const patchCount = (field: "followerCount" | "followingCount", d: number) =>
    void mutate<ProfileResponse>(
      keys.profile(profile.username),
      (x) => (x ? { ...x, [field]: Math.max(0, x[field] + d) } : x),
      { revalidate: false },
    )

  async function remove(u: UserSummaryResponse) {
    const before = list.items
    await optimistic({
      apply: () => {
        setLeaving((l) => [...l, u.id])
        setTimeout(() => list.update((items) => items.filter((x) => x.id !== u.id)), 220)
        patchCount("followerCount", -1)
      },
      rollback: () => {
        setLeaving((l) => l.filter((x) => x !== u.id))
        list.update(() => before)
        patchCount("followerCount", 1)
      },
      request: () => api.me.removeFollower(u.id),
      failMessage: t({ en: `Couldn’t remove ${firstName(u.displayName)}`, km: "មិនអាចដកចេញបានទេ" }),
      locale,
    })
  }

  if (list.isLoading) return <ListSkeleton />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return (
      <EmptyState
        className="animate-fade-in"
        icon={<Users />}
        title={
          tab === "followers"
            ? t({ en: "No followers yet", km: "មិនទាន់មានអ្នកតាមដាន" })
            : t({ en: "Not following anyone yet", km: "មិនទាន់តាមដាននរណាម្នាក់" })
        }
        description={
          profile.isMe
            ? t({ en: "Find friends in Search.", km: "ស្វែងរកមិត្តក្នុងការស្វែងរក។" })
            : t({ en: "Check back later.", km: "សូមពិនិត្យពេលក្រោយ។" })
        }
      />
    )

  return (
    <>
      <ul className="mt-3 flex flex-col">
        {shown.map((u, i) => (
          <li
            key={u.id}
            style={staggerStyle(i, firstLoad)}
            data-collapsed={leaving.includes(u.id) || undefined}
            className={cn("collapsible", firstLoad && "animate-enter stagger")}
          >
            <div className="flex min-h-0 items-center gap-3 overflow-hidden py-2.5">
              <Link
                href={`/u/${u.username}`}
                onMouseEnter={() => warmProfile(u.username)}
                onFocus={() => warmProfile(u.username)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
              >
                <UserAvatar src={u.avatarUrl} alt="" size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-title-s hover:underline">{u.displayName}</span>
                  <span className="block truncate text-caption text-faint">@{u.username}</span>
                </span>
              </Link>
              {profile.isMe && tab === "followers" && (
                <Button variant="outline" size="sm" className="press" onClick={() => void remove(u)} lang={locale}>
                  {t({ en: "Remove", km: "ដកចេញ" })}
                </Button>
              )}
              {profile.isMe && tab === "following" && (
                <FollowButton
                  userId={u.id}
                  name={u.displayName}
                  status="following"
                  size="sm"
                  onChange={(s) => patchCount("followingCount", s === "following" ? 1 : -1)}
                />
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="py-8 text-center text-body-m text-muted-foreground" lang={locale}>
            {t({ en: `No one matches “${q}”.`, km: `គ្មាននរណាត្រូវនឹង “${q}” ទេ។` })}
          </li>
        )}
      </ul>
      <ListFooter list={list} />
    </>
  )
}

function ListSkeleton({ header }: { header?: boolean }) {
  return (
    <div
      className={cn("flex flex-col gap-3", header ? "rounded-[28px] border border-line bg-surface p-5" : "mt-4")}
      aria-busy="true"
    >
      {header && <Skeleton className="mb-2 h-11 w-full rounded-full" />}
      {Array.from({ length: 8 }, (_, i) => (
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
