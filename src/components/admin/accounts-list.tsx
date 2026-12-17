"use client"

/**
 * Accounts (V9): GET /admin/users?q=&status=&verified= (cursor paged, newest first).
 * Search by name / @username / email, filter by status and verified; each row opens the account review.
 */
import { useDeferredValue, useEffect, useState } from "react"
import Link from "next/link"
import { ChevronRight, Search, Users } from "lucide-react"

import { AdminQueueRowSkeleton, AdminQueueRowsSkeleton } from "@/components/events/page-skeletons"
import { EmptyState, VerifiedBadge } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { compactNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { AdminUserRowResponse, AdminUserStatusFilter } from "@/types/api"

type StatusTab = "all" | AdminUserStatusFilter

const STATUS_TABS: { id: StatusTab; label: Copy }[] = [
  { id: "all", label: { en: "All", km: "ទាំងអស់" } },
  { id: "active", label: { en: "Active", km: "សកម្ម" } },
  { id: "suspended", label: { en: "Suspended", km: "ផ្អាក" } },
  { id: "deactivated", label: { en: "Deactivated", km: "បិទ" } },
  { id: "deleting", label: { en: "Deleting", km: "កំពុងលុប" } },
]

/** Status shown on a row: "deleting" when a deletion is scheduled, otherwise the account status. */
export function rowStatus(u: Pick<AdminUserRowResponse, "status" | "deleteAfter">): AdminUserStatusFilter {
  return u.deleteAfter ? "deleting" : u.status
}

export function AccountsList() {
  const { t, locale } = useLocale()
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  const [status, setStatus] = useState<StatusTab>("all")
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 300)
    return () => clearTimeout(id)
  }, [q])
  // The filter UI updates on the click; the list follows in the background
  const listStatus = useDeferredValue(status)
  const listVerified = useDeferredValue(verifiedOnly)
  const list = useCursorList(["admin-users", debounced, listStatus, listVerified], (cursor) =>
    api.admin.users({
      q: debounced || undefined,
      status: listStatus === "all" ? undefined : listStatus,
      verified: listVerified ? true : undefined,
      cursor,
      limit: 30,
    }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const stale = listStatus !== status || listVerified !== verifiedOnly || (list.isLoading && list.items.length > 0)

  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 lang={locale} className="text-h1 text-foreground">
          {t({ en: "Accounts", km: "គណនី" })}
        </h1>
        <div className="relative w-full sm:w-[340px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <label htmlFor="accounts-search" className="sr-only">
            {t({ en: "Search by name, username or email", km: "ស្វែងរកតាមឈ្មោះ ឈ្មោះអ្នកប្រើ ឬអ៊ីមែល" })}
          </label>
          <input
            id="accounts-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t({ en: "Name, @username or email", km: "ឈ្មោះ @ឈ្មោះអ្នកប្រើ ឬអ៊ីមែល" })}
            className="h-11 w-full rounded-full border border-line-default bg-surface pr-4 pl-11 text-body-m text-foreground outline-none placeholder:text-faint focus-visible:border-ring focus-visible:shadow-focus"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 scrollbar-none overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedTabs
            className="w-max"
            ariaLabel={t({ en: "Status", km: "ស្ថានភាព" })}
            value={status}
            onChange={setStatus}
            items={STATUS_TABS.map((s) => ({ id: s.id, label: t(s.label), lang: locale }))}
          />
        </div>
        <button
          type="button"
          lang={locale}
          aria-pressed={verifiedOnly}
          onClick={() => setVerifiedOnly((v) => !v)}
          className={cn(
            "flex h-11 press items-center gap-2 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus md:h-9",
            verifiedOnly
              ? "border-primary/50 bg-brand-soft text-on-soft"
              : "border-line-default bg-surface hover:bg-subtle",
          )}
        >
          <VerifiedBadge /> {t({ en: "Verified only", km: "បានផ្ទៀងផ្ទាត់តែប៉ុណ្ណោះ" })}
        </button>
      </div>

      <section
        aria-label={t({ en: "Accounts", km: "គណនី" })}
        className={cn("mt-4 transition-opacity duration-standard", stale && "opacity-60")}
        aria-busy={stale || undefined}
      >
        {list.isLoading && list.items.length === 0 ? (
          <AdminQueueRowsSkeleton />
        ) : list.error && list.items.length === 0 ? (
          <InlineError error={list.error} onRetry={() => void list.refresh()} />
        ) : list.items.length === 0 ? (
          <div className="rounded-[20px] border border-line bg-surface">
            <EmptyState
              icon={<Users />}
              title={t({ en: "No accounts match", km: "រកមិនឃើញគណនី" })}
              description={t({ en: "Try another search or status.", km: "សាកល្បងការស្វែងរក ឬស្ថានភាពផ្សេង។" })}
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
            <ul>
              {list.items.map((u, i) => (
                <li
                  key={u.id}
                  style={staggerStyle(i, firstLoad)}
                  className={cn("border-b border-line last:border-b-0", firstLoad && "animate-enter stagger")}
                >
                  <AccountRow user={u} />
                </li>
              ))}
            </ul>
            <ListFooter list={list} skeleton={<AdminQueueRowSkeleton />} />
          </div>
        )}
      </section>
    </div>
  )
}

function AccountRow({ user: u }: { user: AdminUserRowResponse }) {
  const { t, locale } = useLocale()
  const status = rowStatus(u)
  const label = STATUS_TABS.find((s) => s.id === status)?.label
  return (
    <Link
      href={`/admin/users/${u.id}`}
      className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-micro outline-none hover:bg-subtle focus-visible:bg-hover"
    >
      <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-title-s text-foreground">
          @{u.username} {u.verified && <VerifiedBadge />}
          {u.role === "admin" && (
            <span lang={locale} className="rounded-full bg-subtle px-2 py-0.5 text-label-s text-muted-foreground">
              {t({ en: "admin", km: "អ្នកគ្រប់គ្រង" })}
            </span>
          )}
        </span>
        <span className="block truncate text-caption text-muted-foreground">
          {[u.displayName, u.email].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span lang={locale} className="hidden w-40 shrink-0 text-caption text-muted-foreground md:block">
        {compactNumber(u.followerCount)} {t({ en: "followers", km: "អ្នកតាមដាន" })} · {compactNumber(u.postCount)}{" "}
        {t({ en: "posts", km: "ការបង្ហោះ" })}
        <span className="block text-faint">
          {u.lastActiveAt ? <RelativeTime iso={u.lastActiveAt} long /> : t({ en: "never active", km: "មិនដែលសកម្ម" })}
        </span>
      </span>
      {label && (
        <span
          lang={locale}
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-label-s",
            status === "active" && "bg-success-soft text-success",
            status === "suspended" && "bg-warning-soft text-warning",
            (status === "deactivated" || status === "deleting") && "bg-subtle text-muted-foreground",
          )}
        >
          {t(label)}
        </span>
      )}
      <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
    </Link>
  )
}
