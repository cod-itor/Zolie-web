"use client"

/** Matches: GET /dating/matches (cursor paged) → open chat (/messages/{conversationId}); unmatch → DELETE /dating/matches/{id}. */
import { useState } from "react"
import Link from "next/link"
import { HeartCrack, HeartHandshake, MessageSquareText, MoreHorizontal } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { RemoteImage } from "@/components/shared/remote-image"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { optimistic } from "@/lib/api/optimistic"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type { MatchResponse } from "@/types/api"

import { interestName, nameAge, snehKeys } from "./sneh-data"

/** Active matches only (the API drops ended ones); the first page is always revalidated so an unmatch elsewhere disappears. */
export const useMatches = () =>
  useCursorList(snehKeys.matches, (cursor) => api.dating.matches({ cursor, limit: 20 }), {
    revalidateFirstPage: true,
  })

export function SnehMatches() {
  const { t, locale } = useLocale()
  const list = useMatches()
  // Live: the other person unmatched → the match's conversation is removed; drop the row quietly
  useRealtime("conversations", ({ conversationId, event }) => {
    if (event === "removed") list.update((items) => items.filter((m) => m.conversationId !== conversationId))
  })
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const [confirm, setConfirm] = useState<MatchResponse | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  async function unmatch(m: MatchResponse) {
    setConfirm(null)
    setRemoving(m.id)
    await new Promise((r) => setTimeout(r, 220))
    await optimistic({
      apply: () => list.update((items) => items.filter((x) => x.id !== m.id)),
      rollback: () => list.update((items) => (items.some((x) => x.id === m.id) ? items : [m, ...items])),
      request: () => api.dating.unmatch(m.id),
      onSuccess: () =>
        toast(t({ en: `Unmatched with ${m.profile.displayName}`, km: `បានឈប់ផ្គូផ្គងជាមួយ ${m.profile.displayName}` })),
      failMessage: t({ en: "Couldn’t unmatch", km: "មិនអាចឈប់ផ្គូផ្គងបានទេ" }),
      locale,
    })
    setRemoving(null)
  }

  if (list.isLoading) {
    return (
      <div className="mt-5 flex flex-col gap-3" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-[24px] border border-line bg-surface p-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-40 rounded-full" />
              <Skeleton className="h-3 w-56 rounded-full" />
            </div>
            <Skeleton className="h-10 w-28 rounded-full" />
          </div>
        ))}
      </div>
    )
  }
  if (list.error && list.items.length === 0) {
    return <InlineError className="mt-5" error={list.error} onRetry={() => void list.refresh()} />
  }
  if (list.items.length === 0) {
    return (
      <div className="mt-5 animate-fade-in rounded-[24px] border border-line bg-surface">
        <EmptyState
          icon={<HeartHandshake />}
          title={t({ en: "No matches yet", km: "មិនទាន់មានការផ្គូផ្គង" })}
          description={t({
            en: "When you and someone both say yes, they’ll show up here.",
            km: "ពេលអ្នក និងនរណាម្នាក់និយាយថាបាទ/ចាស ពួកគេនឹងបង្ហាញនៅទីនេះ។",
          })}
          action={
            <Button asChild>
              <Link href="/sneh">{t({ en: "See today’s picks", km: "មើលការជ្រើសរើសថ្ងៃនេះ" })}</Link>
            </Button>
          }
        />
      </div>
    )
  }
  return (
    <>
      <ul className="mt-5 flex flex-col gap-3">
        {list.items.map((m, i) => {
          const c = m.profile
          return (
            <li
              key={m.id}
              style={staggerStyle(i, firstLoad)}
              className={cn("collapsible", firstLoad && "animate-enter stagger")}
              data-collapsed={removing === m.id}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="flex items-center gap-4 rounded-[24px] border border-line bg-surface p-4">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-full bg-subtle ring-2 ring-pink ring-offset-2 ring-offset-surface">
                    <RemoteImage
                      src={c.photos[0]?.url}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                      onExpired={() => void list.refresh()}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-title-m">{nameAge(c)}</p>
                    <p lang={locale} className="mt-0.5 truncate text-body-s text-muted-foreground">
                      {t({ en: "Matched ", km: "បានផ្គូផ្គង " })}
                      <RelativeTime iso={m.createdAt} long />
                      {c.sharedInterests.length > 0 &&
                        ` · ${c.sharedInterests.map((x) => interestName(x, locale)).join(", ")}`}
                    </p>
                  </div>
                  {m.conversationId && (
                    <Button asChild className="press" lang={locale}>
                      <Link href={`/messages/${m.conversationId}`} prefetch={false}>
                        <MessageSquareText />{" "}
                        <span className="hidden sm:inline">{t({ en: "Say hi", km: "និយាយសួស្តី" })}</span>
                      </Link>
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={t({ en: "More", km: "បន្ថែម" })}>
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(m)} lang={locale}>
                        <HeartCrack /> {t({ en: "Unmatch", km: "ឈប់ផ្គូផ្គង" })}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <ListFooter list={list} />
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle lang={locale}>
              {t({
                en: `Unmatch with ${confirm?.profile.displayName}?`,
                km: `ឈប់ផ្គូផ្គងជាមួយ ${confirm?.profile.displayName}?`,
              })}
            </DialogTitle>
            <DialogDescription lang={locale}>
              {t({
                en: "You won’t see each other on Sneh again and the chat closes. This can’t be undone.",
                km: "អ្នកនឹងមិនឃើញគ្នានៅស្នេហ៍ទៀតទេ ហើយការជជែកនឹងបិទ។",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t({ en: "Keep match", km: "រក្សាការផ្គូផ្គង" })}</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => confirm && void unmatch(confirm)}>
              {t({ en: "Unmatch", km: "ឈប់ផ្គូផ្គង" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
