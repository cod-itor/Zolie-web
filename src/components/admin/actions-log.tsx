"use client"

/** Actions log (V9): GET /admin/actions — every moderation action, newest first, cursor paged. */
import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import { AdminQueueRowSkeleton, AdminQueueRowsSkeleton } from "@/components/events/page-skeletons"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { AdminActionResponse } from "@/types/api"

import { actionLabel } from "./account-review"

export function ActionsLog() {
  const { t, locale } = useLocale()
  const list = useCursorList(["admin-actions"], (cursor) => api.admin.actions({ cursor, limit: 40 }), {
    revalidateFirstPage: true,
  })
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  return (
    <div className="max-w-[960px] px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <h1 lang={locale} className="text-h1 text-foreground">
        {t({ en: "Actions log", km: "កំណត់ហេតុសកម្មភាព" })}
      </h1>
      <p lang={locale} className="mb-5 text-body-m text-muted-foreground">
        {t({ en: "Every action a moderator took, newest first", km: "គ្រប់សកម្មភាពរបស់អ្នកសម្របសម្រួល ថ្មីបំផុតមុន" })}
      </p>
      {list.isLoading && list.items.length === 0 ? (
        <AdminQueueRowsSkeleton />
      ) : list.error && list.items.length === 0 ? (
        <InlineError error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <div className="rounded-[20px] border border-line bg-surface">
          <EmptyState
            icon={<ShieldCheck />}
            title={t({ en: "No actions yet", km: "មិនទាន់មានសកម្មភាព" })}
            description={t({
              en: "Actions on reports and accounts show up here.",
              km: "សកម្មភាពលើរបាយការណ៍ និងគណនីបង្ហាញនៅទីនេះ។",
            })}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
          <ol>
            {list.items.map((a, i) => (
              <li
                key={a.id}
                style={staggerStyle(i, firstLoad)}
                className={cn("border-b border-line last:border-b-0", firstLoad && "animate-enter stagger")}
              >
                <ActionRow action={a} />
              </li>
            ))}
          </ol>
          <ListFooter list={list} skeleton={<AdminQueueRowSkeleton />} />
        </div>
      )}
    </div>
  )
}

function ActionRow({ action: a }: { action: AdminActionResponse }) {
  const { t, locale } = useLocale()
  const l = actionLabel(a.action)
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
      <span className={cn("size-2 shrink-0 rounded-full", l.dot)} aria-hidden="true" />
      <span lang={locale} className="w-[150px] shrink-0 text-title-s text-foreground">
        {t(l.label)}
      </span>
      <span className="min-w-0 flex-1 text-body-m text-foreground">
        {a.targetUser ? (
          <Link href={`/admin/users/${a.targetUser.id}`} className="hover:underline">
            @{a.targetUser.username}
          </Link>
        ) : (
          <span className="text-muted-foreground">{a.targetType}</span>
        )}
        {a.note && <span className="text-muted-foreground"> · {a.note}</span>}
      </span>
      <span className="text-caption text-faint">
        {a.admin ? `@${a.admin.username} · ` : ""}
        <RelativeTime iso={a.createdAt} long />
      </span>
    </div>
  )
}
