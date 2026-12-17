"use client"

/**
 * Clips (reels) feed — GET /reels/feed?tab=for_you|following, cursor paging.
 *   • one vertical scroll-snap column (native momentum on touch, one clip per swipe), full screen on phones
 *   • ↑/↓ and J/K, previous/next buttons on tablet + desktop
 *   • videos mount only around the visible clip and play only while visible (IntersectionObserver)
 *   • next page loads when 3 clips are left · deep link /clips?id=… pins that clip first (GET /reels/{id})
 *   • like / save / share optimistic, comments via CommentsPanel, report, delete own clip
 *   • watch time batched to POST /reels/views
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useSWRConfig } from "swr"
import { ChevronDown, ChevronUp, Clapperboard, Music, Plus, Users } from "lucide-react"
import { toast } from "sonner"

import { CommentsPanel } from "@/components/feed/comments"
import { useAuthGate } from "@/components/guest/auth-gate"
import { FollowButton } from "@/components/profile/follow-button"
import { SaveToCollectionDialog } from "@/components/profile/collection-picker"
import { ReportDialog } from "@/components/report/report-flow"
import { EmptyState } from "@/components/shared/bits"
import { InlineError } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { api, hasCode } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { compactNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { DEFAULT_REACTION } from "@/lib/reactions"
import { cn } from "@/lib/utils"
import type { ReelResponse } from "@/types/api"

import { ClipStage, type ClipActions } from "./clip-stage"
import { applyLike, patchById, reconcileLike, reconcileSave, removeById, withFirst } from "./clip-utils"
import { useReelViews } from "./use-reel-views"

type Tab = "for_you" | "following"
const TABS: { id: Tab; label: Copy }[] = [
  { id: "for_you", label: { en: "For you", km: "សម្រាប់អ្នក" } },
  { id: "following", label: { en: "Following", km: "កំពុងតាមដាន" } },
]
const PAGE = 8
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function ClipsFeed() {
  const { t, locale } = useLocale()
  const params = useSearchParams()
  const deepId = params.get("id")
  const me = useMaybeMe()
  const signedIn = !!me
  const gate = useAuthGate()
  const { mutate } = useSWRConfig()

  const [tab, setTab] = useState<Tab>("for_you")
  const list = useCursorList(keys.reelsFeed(tab), (cursor) => api.reels.feed(tab, { cursor, limit: PAGE }))
  const deep = useApi(deepId ? keys.reel(deepId) : null, () => api.reels.get(deepId as string), {
    // A freshly uploaded clip opens while it is still processing: keep checking until it's ready
    refreshInterval: (r) => (r?.status === "processing" ? 3000 : 0),
  })
  const pinned = tab === "for_you" ? deep.data : null
  const items = useMemo(() => withFirst(list.items, pinned), [list.items, pinned])

  const [active, setActive] = useState(0)
  const current = items[Math.min(active, Math.max(0, items.length - 1))] ?? null
  const [muted, setMuted] = useState(true)
  const views = useReelViews(signedIn)
  const scroller = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLElement>(null)

  const [commentsId, setCommentsId] = useState<string | null>(null)
  const [reportFor, setReportFor] = useState<ReelResponse | null>(null)
  const [collectFor, setCollectFor] = useState<ReelResponse | null>(null)
  const [deleteFor, setDeleteFor] = useState<ReelResponse | null>(null)
  const commentsReel = commentsId ? (items.find((r) => r.id === commentsId) ?? null) : null

  // Deep link to a clip that doesn't exist (deleted, private): say so once, keep the feed
  const deepMissing = !!deepId && hasCode(deep.error, "NOT_FOUND", "FORBIDDEN")
  useEffect(() => {
    if (deepMissing) toast(t({ en: "This clip isn’t available anymore", km: "ក្លីបនេះមិនមានទៀតទេ" }))
  }, [deepMissing, t])

  // ── cache edits: the feed page(s) + the single-clip key read by deep links ──
  const patch = useCallback(
    (id: string, fn: (r: ReelResponse) => ReelResponse) => {
      list.update((all) => patchById(all, id, fn))
      void mutate<ReelResponse>(keys.reel(id), (r) => (r ? fn(r) : r), { revalidate: false })
    },
    [list, mutate],
  )

  const refetching = useRef(new Set<string>())
  const actions: ClipActions = useMemo(
    () => ({
      like: (reel, opts) => {
        if (gate({ action: "react", name: reel.author.displayName.split(" ")[0] })) return
        if (opts?.onlyLike && reel.likedByMe) return
        const liked = !reel.likedByMe
        const before = { likedByMe: reel.likedByMe, myReaction: reel.myReaction, likeCount: reel.likeCount }
        void optimistic({
          apply: () => patch(reel.id, (r) => applyLike(r, liked, liked ? DEFAULT_REACTION : null)),
          rollback: () => patch(reel.id, (r) => ({ ...r, ...before })),
          request: () => (liked ? api.reels.like(reel.id, DEFAULT_REACTION) : api.reels.unlike(reel.id)),
          onSuccess: (res) => patch(reel.id, (r) => reconcileLike(r, res)),
          failMessage: t({ en: "Couldn’t update your like", km: "មិនអាចកែការចូលចិត្តបានទេ" }),
          locale,
        })
      },
      save: (reel) => {
        if (gate({ action: "save" })) return
        const saved = !reel.savedByMe
        void optimistic({
          apply: () => patch(reel.id, (r) => ({ ...r, savedByMe: saved })),
          rollback: () => patch(reel.id, (r) => ({ ...r, savedByMe: !saved })),
          request: () => (saved ? api.reels.save(reel.id) : api.reels.unsave(reel.id)),
          onSuccess: (res) => {
            patch(reel.id, (r) => reconcileSave(r, res))
            toast.success(
              res.saved
                ? t({ en: "Saved", km: "បានរក្សាទុក" })
                : t({ en: "Removed from saved", km: "បានដកចេញពីការរក្សាទុក" }),
            )
          },
          failMessage: t({ en: "Couldn’t save this clip", km: "មិនអាចរក្សាទុកក្លីបនេះបានទេ" }),
          locale,
        })
      },
      shared: (reel) => {
        if (!signedIn) return
        api.reels
          .share(reel.id)
          .then((res) => patch(reel.id, (r) => ({ ...r, shareCount: res.shareCount })))
          .catch(() => {})
      },
      openComments: (reel) => {
        // Desktop shows comments beside the clip; smaller screens open a sheet
        if (window.matchMedia("(min-width: 1024px)").matches && asideRef.current) {
          asideRef.current.querySelector<HTMLElement>("textarea, input")?.focus()
          return
        }
        setCommentsId(reel.id)
      },
      collect: (reel) => {
        if (gate({ action: "save" })) return
        setCollectFor(reel)
      },
      report: (reel) => {
        if (gate({ action: "more" })) return
        setReportFor(reel)
      },
      remove: (reel) => setDeleteFor(reel),
      refetch: (reel) => {
        if (refetching.current.has(reel.id)) return
        refetching.current.add(reel.id)
        api.reels
          .get(reel.id)
          .then((fresh) => patch(reel.id, () => fresh))
          .catch(() => {})
          .finally(() => setTimeout(() => refetching.current.delete(reel.id), 30_000))
      },
    }),
    [gate, patch, t, locale, signedIn],
  )

  async function confirmDelete() {
    const reel = deleteFor
    if (!reel) return
    setDeleteFor(null)
    const snapshot = list.items
    await optimistic({
      apply: () => {
        list.update((all) => removeById(all, reel.id))
        void mutate(keys.reel(reel.id), undefined, { revalidate: false })
      },
      rollback: () => list.update(() => snapshot),
      request: () => api.reels.remove(reel.id),
      onSuccess: () => {
        toast.success(t({ en: "Clip deleted", km: "បានលុបក្លីប" }))
        if (me) void mutate(keys.userReels(me.id))
      },
      failMessage: t({ en: "Couldn’t delete this clip", km: "មិនអាចលុបក្លីបនេះបានទេ" }),
      locale,
    })
  }

  // ── which clip is on screen ──
  useEffect(() => {
    const root = scroller.current
    if (!root) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index))
        }
      },
      { root, threshold: 0.6 },
    )
    root.querySelectorAll("[data-index]").forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items.length, tab])

  // Load the next page early (3 clips before the end)
  const { hasMore, loadMore } = list
  useEffect(() => {
    if (hasMore && items.length - active <= 3) loadMore()
  }, [active, items.length, hasMore, loadMore])

  const goTo = useCallback(
    (i: number) => {
      const root = scroller.current
      if (!root || items.length === 0) return
      const target = Math.min(items.length - 1, Math.max(0, i))
      root
        .querySelector<HTMLElement>(`[data-index="${target}"]`)
        ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })
    },
    [items.length],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (el.closest("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")) return
      const k = e.key.toLowerCase()
      const dir = k === "arrowdown" || k === "j" ? 1 : k === "arrowup" || k === "k" ? -1 : 0
      if (dir) {
        e.preventDefault()
        goTo(active + dir)
      } else if (k === "m") {
        setMuted((m) => !m)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [goTo, active])

  function changeTab(next: Tab) {
    if (next === tab) return
    if (next === "following" && gate({ action: "follow" })) return
    setTab(next)
    setActive(0)
    scroller.current?.scrollTo({ top: 0 })
  }

  const tabs = signedIn ? TABS : TABS.slice(0, 1)
  const loading = list.isLoading && items.length === 0
  const failed = !!list.error && items.length === 0
  const empty = !loading && !failed && items.length === 0

  return (
    <main className="md:mx-auto md:flex md:max-w-[1176px] md:gap-10 md:px-6 md:pt-5 md:pb-6 xl:px-10">
      <div className="md:flex md:flex-1 md:flex-col md:items-center lg:flex-none xl:ml-20">
        {/* Tablet + desktop header */}
        <div className="mb-4 hidden w-full items-center gap-2 md:flex">
          <SegmentedTabs
            ariaLabel={t({ en: "Clips feed", km: "ព័ត៌មានក្លីប" })}
            value={tab}
            onChange={changeTab}
            items={tabs.map((x) => ({ id: x.id, label: t(x.label), lang: locale }))}
          />
          {signedIn && (
            <Button size="sm" variant="outline" className="ml-auto press" asChild>
              <Link href="/clips/upload">
                <Plus /> <span lang={locale}>{t({ en: "New clip", km: "ក្លីបថ្មី" })}</span>
              </Link>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-5">
          <div
            ref={scroller}
            aria-label={t({ en: "Clips", km: "ក្លីប" })}
            className="fixed inset-0 z-0 scrollbar-none snap-y snap-mandatory overflow-y-auto overscroll-contain bg-black md:relative md:inset-auto md:z-auto md:aspect-[9/16] md:h-[min(836px,calc(100dvh-108px))] md:rounded-[28px] md:shadow-lg"
          >
            {loading ? (
              <ClipSkeleton />
            ) : failed ? (
              <div className="flex h-dvh items-center justify-center p-6 md:h-full">
                <InlineError error={list.error} onRetry={() => void list.refresh()} className="w-full" />
              </div>
            ) : empty ? (
              <div className="flex h-dvh items-center justify-center md:h-full">
                <EmptyClips tab={tab} signedIn={signedIn} />
              </div>
            ) : (
              items.map((r, i) => (
                <section
                  key={r.id}
                  data-index={i}
                  aria-roledescription={t({ en: "clip", km: "ក្លីប" })}
                  aria-label={`${r.author.username} · ${i + 1}`}
                  className="relative h-dvh snap-start snap-always md:h-full"
                >
                  <ClipStage
                    reel={r}
                    active={i === active}
                    near={Math.abs(i - active) <= 1}
                    priority={i === 0}
                    muted={muted}
                    onToggleMute={() => setMuted((m) => !m)}
                    views={signedIn ? views : null}
                    actions={actions}
                    signedIn={signedIn}
                  />
                </section>
              ))
            )}
            {items.length > 0 && list.isLoadingMore && (
              <div className="flex h-24 snap-end items-center justify-center text-white/70" aria-busy="true">
                <span className="size-6 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              </div>
            )}
          </div>

          <div className="hidden flex-col gap-3 md:flex">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t({ en: "Previous clip", km: "ក្លីបមុន" })}
              disabled={active === 0}
              onClick={() => goTo(active - 1)}
              className="press border-0 bg-subtle"
            >
              <ChevronUp />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t({ en: "Next clip", km: "ក្លីបបន្ទាប់" })}
              disabled={active >= items.length - 1}
              onClick={() => goTo(active + 1)}
              className="press border-0 bg-subtle"
            >
              <ChevronDown />
            </Button>
          </div>
        </div>
        <p lang={locale} className="mt-3 hidden self-start text-caption text-faint md:block">
          {t({ en: "↑ ↓ or J K to move · M to mute", km: "↑ ↓ ឬ J K ដើម្បីប្តូរ · M បិទសំឡេង" })}
        </p>
      </div>

      {current && (
        <aside
          ref={asideRef}
          aria-label={t({ en: "About this clip", km: "អំពីក្លីបនេះ" })}
          className="hidden w-[360px] shrink-0 flex-col gap-5 lg:flex"
        >
          <ClipAside
            key={current.id}
            reel={current}
            signedIn={signedIn}
            onCount={(d) => patch(current.id, (r) => ({ ...r, commentCount: Math.max(0, r.commentCount + d) }))}
          />
        </aside>
      )}

      {/* Phone tabs over the video */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-center gap-5 pt-[max(14px,env(safe-area-inset-top))] md:hidden">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            lang={locale}
            onClick={() => changeTab(x.id)}
            aria-pressed={tab === x.id}
            className={cn(
              "pointer-events-auto relative text-title-m drop-shadow transition-colors duration-micro",
              tab === x.id ? "text-white" : "text-white/65",
            )}
          >
            {t(x.label)}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-x-2 -bottom-1 h-0.5 origin-center rounded-full bg-white transition-transform duration-standard ease-enter",
                tab === x.id ? "scale-x-100" : "scale-x-0",
              )}
            />
          </button>
        ))}
        {signedIn && (
          <Link
            href="/clips/upload"
            aria-label={t({ en: "New clip", km: "ក្លីបថ្មី" })}
            className="pointer-events-auto absolute right-4 flex size-10 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm"
          >
            <Plus className="size-5" />
          </Link>
        )}
      </div>

      {/* Comments on phones + tablets */}
      <Sheet open={!!commentsReel} onOpenChange={(o) => !o && setCommentsId(null)}>
        <SheetContent
          side="bottom"
          className="mx-auto flex h-[78dvh] max-w-[560px] flex-col gap-0 rounded-t-[28px] p-0"
        >
          <SheetTitle lang={locale} className="px-6 pt-5 pb-1 text-title-l">
            {t({ en: "Comments", km: "មតិ" })}
            {commentsReel ? ` · ${compactNumber(commentsReel.commentCount)}` : ""}
          </SheetTitle>
          <SheetDescription className="sr-only">
            {t({ en: "Comments on this clip", km: "មតិលើក្លីបនេះ" })}
          </SheetDescription>
          {commentsReel && (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <CommentsPanel
                kind="reel"
                targetId={commentsReel.id}
                commentsEnabled={commentsReel.commentsEnabled}
                ownsContent={commentsReel.isMine}
                onCountChange={(d) =>
                  patch(commentsReel.id, (r) => ({ ...r, commentCount: Math.max(0, r.commentCount + d) }))
                }
              />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {collectFor && (
        <SaveToCollectionDialog
          target={{ reelId: collectFor.id }}
          open={!!collectFor}
          onOpenChange={(o) => !o && setCollectFor(null)}
        />
      )}
      {reportFor && (
        <ReportDialog
          target={{ type: "reel", id: reportFor.id, label: `@${reportFor.author.username}` }}
          open={!!reportFor}
          onOpenChange={(o) => !o && setReportFor(null)}
        />
      )}

      <Dialog open={!!deleteFor} onOpenChange={(o) => !o && setDeleteFor(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogTitle lang={locale}>{t({ en: "Delete this clip?", km: "លុបក្លីបនេះ?" })}</DialogTitle>
          <DialogDescription lang={locale}>
            {t({
              en: "It will be removed for everyone, with its likes and comments. This can’t be undone.",
              km: "វានឹងត្រូវដកចេញសម្រាប់គ្រប់គ្នា រួមទាំងការចូលចិត្ត និងមតិ។ មិនអាចត្រឡប់វិញបានទេ។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteFor(null)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()}>
              {t({ en: "Delete", km: "លុប" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}

/** Desktop side panel: author, caption, sound and the comments for the visible clip. */
function ClipAside({
  reel,
  signedIn,
  onCount,
}: {
  reel: ReelResponse
  signedIn: boolean
  onCount: (d: number) => void
}) {
  const { t, locale } = useLocale()
  const username = reel.author.username
  const profile = useApi(signedIn && !reel.isMine ? keys.profile(username) : null, () => api.users.profile(username))
  const p = profile.data
  return (
    <>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <div className="flex items-center gap-3">
          {/* Same destination as the name link below: keep it out of the tab order and the a11y tree */}
          <Link href={`/u/${username}`} tabIndex={-1} aria-hidden="true" className="rounded-full">
            <UserAvatar src={reel.author.avatarUrl} alt="" size={48} />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/u/${username}`} className="block truncate text-title-m hover:underline">
              {reel.author.displayName}
            </Link>
            <p className="truncate text-caption text-faint">
              @{username}
              {p
                ? ` · ${compactNumber(p.followerCount)} ${t({ en: p.followerCount === 1 ? "follower" : "followers", km: "អ្នកតាមដាន" })}`
                : ""}
            </p>
          </div>
          {p && !p.isMe && (
            <FollowButton
              userId={p.id}
              name={p.displayName}
              status={p.followStatus}
              followsMe={p.followsMe}
              size="sm"
              onChange={(followStatus) => void profile.mutate({ ...p, followStatus }, { revalidate: false })}
            />
          )}
        </div>
        {reel.caption && (
          <p dir="auto" className="mt-3 text-body-m [overflow-wrap:anywhere] whitespace-pre-line text-muted-foreground">
            {reel.caption}
          </p>
        )}
        <p lang={locale} className="mt-3 text-caption text-faint">
          {compactNumber(reel.viewCount)} {t({ en: "views", km: "ការមើល" })}
        </p>
      </section>
      {reel.sound && (
        <section className="flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-sunrise text-white">
            <Music className="size-6" aria-hidden="true" />
          </span>
          <Link href={`/sounds/${reel.sound.id}`} className="min-w-0 flex-1 hover:underline">
            <span className="block truncate text-title-s">
              {reel.sound.title}
              {reel.sound.artistName ? ` · ${reel.sound.artistName}` : ""}
            </span>
            <span lang={locale} className="block text-caption text-faint">
              {t({
                en: `Used in ${compactNumber(reel.sound.useCount)} clips`,
                km: `ប្រើក្នុង ${compactNumber(reel.sound.useCount)} ក្លីប`,
              })}
            </span>
          </Link>
          {signedIn && (
            <Button size="sm" variant="secondary" className="press" asChild>
              <Link href={`/clips/upload?sound=${reel.sound.id}`} lang={locale}>
                {t({ en: "Use", km: "ប្រើ" })}
              </Link>
            </Button>
          )}
        </section>
      )}
      <section
        aria-label={t({ en: "Comments", km: "មតិ" })}
        className="flex min-h-0 flex-col rounded-[24px] border border-line bg-surface p-4"
      >
        <h2 lang={locale} className="mb-2 text-title-l">
          {t({ en: "Comments", km: "មតិ" })} · {compactNumber(reel.commentCount)}
        </h2>
        <div className="max-h-[min(520px,calc(100dvh-420px))] min-h-[240px] overflow-y-auto">
          <CommentsPanel
            kind="reel"
            targetId={reel.id}
            commentsEnabled={reel.commentsEnabled}
            ownsContent={reel.isMine}
            onCountChange={onCount}
          />
        </div>
      </section>
    </>
  )
}

function EmptyClips({ tab, signedIn }: { tab: Tab; signedIn: boolean }) {
  const { t } = useLocale()
  return (
    <div className="m-4 animate-fade-in rounded-[24px] bg-surface text-foreground">
      <EmptyState
        icon={tab === "following" ? <Users /> : <Clapperboard />}
        title={
          tab === "following"
            ? t({ en: "No clips from people you follow", km: "មិនទាន់មានក្លីបពីអ្នកដែលអ្នកតាមដាន" })
            : t({ en: "No clips yet", km: "មិនទាន់មានក្លីប" })
        }
        description={
          tab === "following"
            ? t({ en: "Follow creators to see their clips here.", km: "តាមដានអ្នកបង្កើត ដើម្បីឃើញក្លីបរបស់ពួកគេនៅទីនេះ។" })
            : t({ en: "Be the first to share a short video.", km: "ក្លាយជាអ្នកដំបូងដែលចែករំលែកវីដេអូខ្លី។" })
        }
        action={
          signedIn ? (
            <Button asChild className="press">
              <Link href="/clips/upload">
                <Plus /> {t({ en: "New clip", km: "ក្លីបថ្មី" })}
              </Link>
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}

/** Matches the stage: dark frame, rail on the right, caption lines bottom-left. */
export function ClipSkeleton() {
  return (
    <div className="relative h-dvh overflow-hidden bg-ink md:h-full" aria-busy="true">
      <div className="shimmer absolute inset-0 opacity-30" />
      <div className="absolute right-3 bottom-[112px] flex flex-col items-center gap-4 md:bottom-5">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="size-10 rounded-full bg-white/15" />
        ))}
      </div>
      <div className="absolute bottom-[112px] left-4 flex w-1/2 flex-col gap-2 md:bottom-5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full bg-white/15" />
          <Skeleton className="h-4 w-24 rounded-full bg-white/15" />
        </div>
        <Skeleton className="h-3.5 w-full rounded-full bg-white/15" />
        <Skeleton className="h-3.5 w-2/3 rounded-full bg-white/15" />
      </div>
    </div>
  )
}
