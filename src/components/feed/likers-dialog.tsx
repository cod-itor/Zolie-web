"use client"

/** "Who reacted" list: GET /posts/{id}/likes with infinite scroll. */
import Link from "next/link"

import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

export function LikersDialog({
  postId,
  count,
  open,
  onOpenChange,
}: {
  postId: string
  count: number
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const list = useCursorList(open ? ["post-likers", postId] : null, (cursor) =>
    api.posts.likers(postId, { cursor, limit: 30 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(640px,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-[420px]">
        <div className="border-b border-line px-6 py-5">
          <DialogTitle lang={locale} className="text-title-l">
            {t({ en: "Reactions", km: "ប្រតិកម្ម" })}
          </DialogTitle>
          <DialogDescription lang={locale} className="text-body-s text-muted-foreground">
            {t({ en: `${fullNumber(count)} people reacted`, km: `មនុស្ស ${fullNumber(count)} នាក់បានប្រតិកម្ម` })}
          </DialogDescription>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {list.isLoading ? (
            <div className="flex flex-col gap-1 p-2" aria-busy="true">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 p-2">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-3.5 w-32 rounded-full" />
                    <Skeleton className="h-3 w-20 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : list.error && list.items.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} className="m-2" />
          ) : list.items.length === 0 ? (
            <p lang={locale} className="px-4 py-10 text-center text-body-m text-muted-foreground">
              {t({ en: "No reactions yet.", km: "មិនទាន់មានប្រតិកម្មនៅឡើយ។" })}
            </p>
          ) : (
            <ul className="flex flex-col">
              {list.items.map((u, i) => (
                <li
                  key={u.id}
                  style={staggerStyle(i, firstLoad)}
                  className={firstLoad ? "animate-enter stagger" : undefined}
                >
                  <Link
                    href={`/u/${u.username}`}
                    onClick={() => onOpenChange(false)}
                    className="flex items-center gap-3 rounded-[16px] p-2 outline-none hover:bg-subtle focus-visible:shadow-focus"
                  >
                    <UserAvatar src={u.avatarUrl} alt="" size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-title-s">{u.displayName}</span>
                      <span className="block truncate text-caption text-faint">@{u.username}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ListFooter list={list} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
