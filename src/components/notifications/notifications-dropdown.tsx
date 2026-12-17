"use client"

/**
 * Notifications dropdown panel. The shell renders it inside a Popover anchored to the top-right bell
 * (md+); this is only the content: sticky header + All / Unread tabs, a list that scrolls inside
 * the panel (infinite), footer link to /notifications.
 * Same SWR list, rows and actions as the page (live pushes slide in at the top, tap marks read).
 */
import { useDeferredValue, useState } from "react"
import Link from "next/link"
import { Bell, CheckCheck } from "lucide-react"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { Button } from "@/components/ui/button"
import { DropdownRowsSkeleton } from "@/components/messages/page-skeletons"
import { useLocale } from "@/lib/i18n/locale"

import { NotificationRow, useMarkAllRead, useNotificationActions, useNotificationList } from "./notifications-view"

type Tab = "all" | "unread"

export function NotificationsDropdownPanel({ onNavigate }: { onNavigate: () => void }) {
  const { t, locale } = useLocale()
  const list = useNotificationList()
  const { markAllRead, hasUnread } = useMarkAllRead(list)
  const { actions } = useNotificationActions(list, onNavigate)
  const [tab, setTab] = useState<Tab>("all")
  const shown = useDeferredValue(tab)
  const unread = list.items.filter((n) => !n.read)
  const items = shown === "unread" ? unread : list.items

  return (
    <div className="flex max-h-[70vh] min-h-0 flex-col">
      <div className="sticky top-0 z-10 shrink-0 border-b border-line bg-surface px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <h2 lang={locale} className="text-title-l">
            {t({ en: "Notifications", km: "ការជូនដំណឹង" })}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            className="press text-brand-text"
            disabled={!hasUnread}
            onClick={() => void markAllRead()}
          >
            <CheckCheck /> {t({ en: "Mark all as read", km: "សម្គាល់ថាបានអានទាំងអស់" })}
          </Button>
        </div>
        <SegmentedTabs
          className="mt-3"
          ariaLabel={t({ en: "Show", km: "បង្ហាញ" })}
          value={tab}
          onChange={setTab}
          items={[
            { id: "all", label: t({ en: "All", km: "ទាំងអស់" }), lang: locale },
            {
              id: "unread",
              label: t({ en: "Unread", km: "មិនទាន់អាន" }),
              lang: locale,
              badge: unread.length ? (
                <span className="rounded-full bg-badge px-1.5 text-[10px] leading-4 text-white tabular-nums">
                  {unread.length > 99 ? "99+" : unread.length}
                </span>
              ) : undefined,
            },
          ]}
        />
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2"
        aria-live="polite"
        aria-relevant="additions"
      >
        {list.isLoading ? (
          <DropdownRowsSkeleton />
        ) : list.error && list.items.length === 0 ? (
          <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
        ) : items.length === 0 ? (
          <div className="flex animate-fade-in flex-col items-center px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand-text">
              <Bell className="size-6" />
            </span>
            <p lang={locale} className="mt-3 text-title-s">
              {shown === "unread"
                ? t({ en: "You’re all caught up", km: "អ្នកបានអានទាំងអស់ហើយ" })
                : t({ en: "No notifications yet", km: "មិនទាន់មានការជូនដំណឹង" })}
            </p>
            <p lang={locale} className="mt-1 text-body-s text-muted-foreground">
              {t({
                en: "Reactions, comments and follows show up here.",
                km: "ប្រតិកម្ម មតិ និងការតាមដាន នឹងបង្ហាញនៅទីនេះ។",
              })}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {items.map((n) => (
              <NotificationRow key={n.id} n={n} actions={actions} compact />
            ))}
          </ul>
        )}
        {!list.isLoading && items.length > 0 && (
          <ListFooter list={list} skeleton={<DropdownRowsSkeleton count={1} />} />
        )}
      </div>

      <div className="shrink-0 border-t border-line px-4 py-3 text-center">
        <Link
          href="/notifications"
          onClick={onNavigate}
          lang={locale}
          className="rounded-full px-3 py-1 text-label-m text-brand-text outline-none hover:underline focus-visible:shadow-focus"
        >
          {t({ en: "See all notifications", km: "មើលការជូនដំណឹងទាំងអស់" })}
        </Link>
      </div>
    </div>
  )
}
