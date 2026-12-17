"use client"

/** Owner-only sheets in the story viewer: who viewed (GET /stories/{id}/viewers) and sticker answers. */
import Link from "next/link"
import { Eye, MessageCircleQuestion } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import type { StickerAnswerResponse, StickerResponse, UserSummaryResponse } from "@/types/api"

export function ViewersSheet({
  storyId,
  viewCount,
  open,
  onOpenChange,
}: {
  storyId: string
  viewCount: number | null
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto flex max-h-[75dvh] max-w-[480px] flex-col gap-0 rounded-t-[28px] p-0"
      >
        <SheetTitle lang={locale} className="px-6 pt-6 text-title-l">
          {t({ en: "Viewers", km: "អ្នកមើល" })}
          {viewCount != null ? ` · ${viewCount}` : ""}
        </SheetTitle>
        <SheetDescription lang={locale} className="px-6 text-body-s text-muted-foreground">
          {t({ en: "Only you can see who viewed your story.", km: "មានតែអ្នកទេដែលអាចឃើញអ្នកមើលរឿងរបស់អ្នក។" })}
        </SheetDescription>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{open && <ViewersList storyId={storyId} />}</div>
      </SheetContent>
    </Sheet>
  )
}

function ViewersList({ storyId }: { storyId: string }) {
  const { t } = useLocale()
  const list = useCursorList(
    ["story-viewers", storyId],
    (cursor) => api.stories.viewers(storyId, { cursor, limit: 30 }),
    {
      revalidateFirstPage: true,
    },
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <RowsSkeleton />
  if (list.error && list.items.length === 0)
    return <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return (
      <EmptyState
        icon={<Eye />}
        title={t({ en: "No viewers yet", km: "មិនទាន់មានអ្នកមើល" })}
        description={t({
          en: "When people watch your story, they’ll show up here.",
          km: "ពេលមានគេមើលរឿងរបស់អ្នក ពួកគេនឹងបង្ហាញនៅទីនេះ។",
        })}
        className="py-8"
      />
    )
  return (
    <>
      <ul className="flex flex-col gap-1">
        {list.items.map((u, i) => (
          <PersonRow key={u.id} user={u} style={staggerStyle(i, firstLoad)} />
        ))}
      </ul>
      <ListFooter list={list} />
    </>
  )
}

function PersonRow({
  user,
  style,
  children,
}: {
  user: UserSummaryResponse
  style?: React.CSSProperties
  children?: React.ReactNode
}) {
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link
        href={`/u/${user.username}`}
        className="flex items-center gap-3 rounded-[14px] p-2 outline-none hover:bg-subtle focus-visible:shadow-focus"
      >
        <UserAvatar src={user.avatarUrl} alt="" size={44} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-title-s">{user.displayName}</span>
          {children ?? <span className="block truncate text-caption text-faint">@{user.username}</span>}
        </span>
      </Link>
    </li>
  )
}

export function StickerAnswersSheet({
  storyId,
  sticker,
  onOpenChange,
}: {
  storyId: string
  sticker: StickerResponse | null
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  return (
    <Sheet open={!!sticker} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto flex max-h-[75dvh] max-w-[480px] flex-col gap-0 rounded-t-[28px] p-0"
      >
        <SheetTitle lang={locale} className="px-6 pt-6 text-title-l">
          {sticker?.type === "countdown"
            ? t({ en: "Reminders", km: "ការរំលឹក" })
            : t({ en: "Responses", km: "ការឆ្លើយតប" })}
        </SheetTitle>
        <SheetDescription dir="auto" className="px-6 text-body-s text-muted-foreground">
          {sticker?.prompt ?? sticker?.emoji ?? ""}
        </SheetDescription>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {sticker && <AnswersList storyId={storyId} sticker={sticker} />}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function AnswersList({ storyId, sticker }: { storyId: string; sticker: StickerResponse }) {
  const { t, locale } = useLocale()
  const key = ["sticker-answers", storyId, sticker.id] as const
  const list = useCursorList<StickerAnswerResponse>(key, (cursor) =>
    api.stories.stickerAnswers(storyId, sticker.id, { cursor, limit: 30 }),
  )
  // Summary (count + slider average) comes with every page; read it from a 1-item call
  const summary = useApi(["sticker-summary", sticker.id], () =>
    api.stories.stickerAnswers(storyId, sticker.id, { limit: 1 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)

  return (
    <>
      {summary.data && (
        <div
          className="mb-3 flex animate-fade-in items-center justify-between rounded-[18px] bg-subtle px-4 py-3"
          lang={locale}
        >
          <span className="text-body-m text-muted-foreground">
            {t({ en: `${summary.data.responseCount} total`, km: `សរុប ${summary.data.responseCount}` })}
          </span>
          {sticker.type === "emoji_slider" && summary.data.sliderAverage != null && (
            <span className="flex items-center gap-2 text-title-m">
              <span className="text-[22px]">{sticker.emoji}</span>
              {t({ en: "Average", km: "មធ្យម" })} {Math.round(summary.data.sliderAverage)}%
            </span>
          )}
        </div>
      )}
      {list.isLoading ? (
        <RowsSkeleton />
      ) : list.error && list.items.length === 0 ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <EmptyState
          icon={<MessageCircleQuestion />}
          title={t({ en: "No responses yet", km: "មិនទាន់មានការឆ្លើយតប" })}
          description={t({ en: "Answers to this sticker will appear here.", km: "ចម្លើយចំពោះស្ទីគ័រនេះនឹងបង្ហាញនៅទីនេះ។" })}
          className="py-8"
        />
      ) : (
        <>
          <ul className="flex flex-col gap-1">
            {list.items.map((a, i) => (
              <PersonRow key={`${a.user.id}-${a.createdAt}`} user={a.user} style={staggerStyle(i, firstLoad)}>
                <span className="block text-body-s [overflow-wrap:anywhere] text-muted-foreground" dir="auto">
                  {a.text ??
                    (a.option != null ? (
                      <span className="inline-flex items-center gap-1.5">
                        {sticker.type === "quiz" && sticker.correctOption != null && (
                          <span aria-hidden="true">{sticker.correctOption === a.option ? "✅" : "❌"}</span>
                        )}
                        {sticker.options?.find((o) => o.index === a.option)?.text ?? `#${a.option + 1}`}
                      </span>
                    ) : a.value != null ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[18px]">{sticker.emoji}</span>
                        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-subtle">
                          <span
                            className="block h-full origin-left bg-primary"
                            style={{ transform: `scaleX(${a.value / 100})` }}
                          />
                        </span>
                        {a.value}%
                      </span>
                    ) : (
                      <RelativeTime iso={a.createdAt} />
                    ))}
                </span>
              </PersonRow>
            ))}
          </ul>
          <ListFooter list={list} />
        </>
      )}
    </>
  )
}

function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-1/2 rounded-full" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
