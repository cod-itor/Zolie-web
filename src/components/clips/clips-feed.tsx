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
import { useCallback, useDeferredValue, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"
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
import { useLiveEvents, useRealtime } from "@/lib/realtime/realtime"
import { compactNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { DEFAULT_REACTION } from "@/lib/reactions"
import { cn } from "@/lib/utils"
import type { ReelResponse } from "@/types/api"

import { ClipStage, type ClipActions } from "./clip-stage"
import { CLIPS_ASIDE, CLIPS_COLUMN, CLIPS_MAIN, ClipAsideSkeleton, ClipSkeleton } from "./page-skeletons"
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
  const live = useLiveEvents()
  const deep = useApi(deepId ? keys.reel(deepId) : null, () => api.reels.get(deepId as string), {
    // A freshly uploaded clip opens while it is still processing: the `media` event says when it's
    // ready; without live events, keep checking every 3 s
    refreshInterval: (r) => (!live && r?.status === "processing" ? 3000 : 0),
  })
  const pinned = tab === "for_you" ? deep.data : null
  const items = useMemo(() => withFirst(list.items, pinned), [list.items, pinned])

  const [active, setActive] = useState(0)
  const current = items[Math.min(active, Math.max(0, items.length - 1))] ?? null
  // The desktop side panel (profile + comments fetches) follows the clip once scrolling settles,
  // so swiping through clips does no network or panel work mid-swipe
  const settledId = useSettled(current?.id ?? null, 300)
  const asideReel = items.find((r) => r.id === settledId) ?? current
  const [muted, setMuted] = useState(true)
  const views = useReelViews(signedIn)
  const scroller = useRef<HTMLDivElement>(null)
  const asideRef = useRef<HTMLElement>(null)

  const commentsSheet = useRef<{ open: (id: string) => void } | null>(null)
  const [reportFor, setReportFor] = useState<ReelResponse | null>(null)
  const [collectFor, setCollectFor] = useState<ReelResponse | null>(null)
  const [deleteFor, setDeleteFor] = useState<ReelResponse | null>(null)

  // Deep link to a clip that doesn't exist (deleted, private): say so once, keep the feed
  const deepMissing = !!deepId && hasCode(deep.error, "NOT_FOUND", "FORBIDDEN")
  useEffect(() => {
    if (deepMissing) toast(t({ en: "This clip isn’t available anymore", km: "ក្លីបនេះមិនមានទៀតទេ" }))
  }, [deepMissing, t])

  // ── cache edits: the feed page(s) + the single-clip key read by deep links ──
  // `list` is a new object every render; read it through a ref so `patch` / `actions` stay stable
  // and the memoised clips don't re-render on every swipe
  const listRef = useRef(list)
  useEffect(() => {
    listRef.current = list
  })
  const patch = useCallback(
    (id: string, fn: (r: ReelResponse) => ReelResponse) => {
      listRef.current.update((all) => patchById(all, id, fn))
      void mutate<ReelResponse>(keys.reel(id), (r) => (r ? fn(r) : r), { revalidate: false })
    },
    [mutate],
  )
  const toggleMute = useCallback(() => setMuted((m) => !m), [])

  // ── live events (written into the cache, no refetch of the feed) ──
  const countedComments = useRef(new Set<string>())
  useRealtime("posts", (e) => {
    if (!("targetType" in e) || e.targetType !== "reel") return
    if (e.type === "stats") {
      // Server counts are the truth; keep my own like / save state
      patch(e.id, (r) => ({ ...r, likeCount: e.likeCount, commentCount: e.commentCount }))
    } else if (e.type === "new_comment") {
      if (countedComments.current.has(e.commentId)) return
      countedComments.current.add(e.commentId)
      if (!e.parentId) patch(e.id, (r) => ({ ...r, commentCount: r.commentCount + 1 }))
      // Refresh the open comments list for that clip only (A's CommentsPanel, cursor list)
      void mutate((key) => {
        if (!Array.isArray(key)) return false
        const base = key[0] === "$inf$" ? (key[1] as unknown[]) : key
        return Array.isArray(base) && base[0] === "comments" && base[1] === "reel" && base[2] === e.id
      })
    }
  })
  const { mutate: refreshDeep } = deep
  useRealtime("reconnected", () => deepId && void refreshDeep())
  useRealtime("media", (e) => {
    if (e.type !== "reel_status") return
    patch(e.reelId, (r) => ({ ...r, status: e.status }))
    // Ready: fetch that one clip for its video / thumbnail URLs
    if (e.status === "ready") void mutate(keys.reel(e.reelId))
  })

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
        commentsSheet.current?.open(reel.id)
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
  // `active` (play / pause / mount the next video) is committed once the scroll has settled, from the
  // snap position (clips are one viewport tall) — one layout read per settled scroll, never per frame,
  // so no video starts or seeks inside a swipe frame.
  const onScreen = useRef(0)
  useEffect(() => {
    const root = scroller.current
    if (!root) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const commit = () => {
      clearTimeout(timer)
      const h = root.clientHeight || 1
      const i = Math.max(0, Math.round(root.scrollTop / h))
      onScreen.current = i
      setActive(i)
    }
    // scrollend where supported; otherwise 140 ms without scroll events
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(commit, 140)
    }
    root.addEventListener("scroll", onScroll, { passive: true })
    root.addEventListener("scrollend", commit)
    return () => {
      clearTimeout(timer)
      root.removeEventListener("scroll", onScroll)
      root.removeEventListener("scrollend", commit)
    }
  }, [])

  // Decode the next posters in idle time after a swipe settles, so the next swipe has nothing to decode
  useEffect(() => {
    const urls = [items[active + 1], items[active + 2]].map((r) => r?.thumbnailUrl).filter((u): u is string => !!u)
    if (urls.length === 0) return
    const run = () =>
      urls.forEach((u) => {
        const img = new Image()
        img.src = u
        void img.decode().catch(() => {})
      })
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback
    if (ric) {
      const id = ric(run)
      return () => window.cancelIdleCallback?.(id)
    }
    const id = setTimeout(run, 200)
    return () => clearTimeout(id)
  }, [active, items])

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
      onScreen.current = target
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
        goTo(onScreen.current + dir)
      } else if (k === "m") {
        setMuted((m) => !m)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [goTo])

  function changeTab(next: Tab) {
    if (next === tab) return
    if (next === "following" && gate({ action: "follow" })) return
    setTab(next)
    setActive(0)
    onScreen.current = 0
    scroller.current?.scrollTo({ top: 0 })
  }

  const tabs = signedIn ? TABS : TABS.slice(0, 1)
  const loading = list.isLoading && items.length === 0
  const failed = !!list.error && items.length === 0
  const empty = !loading && !failed && items.length === 0

  return (
    <main className={CLIPS_MAIN}>
      <div className={CLIPS_COLUMN}>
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
                <EmptyClips tab={tab} signedIn={signedIn} onBrowseForYou={() => changeTab("for_you")} />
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
                  {Math.abs(i - active) <= 2 ? (
                    <ClipStage
                      reel={r}
                      active={i === active}
                      near={Math.abs(i - active) <= 1}
                      priority={i === 0}
                      muted={muted}
                      onToggleMute={toggleMute}
                      views={signedIn ? views : null}
                      actions={actions}
                      signedIn={signedIn}
                    />
                  ) : (
                    // Far from the screen: an empty frame keeps the scroll height; nothing else is mounted
                    <div className="size-full bg-black" aria-hidden="true" />
                  )}
                </section>
              ))
            )}
            {items.length > 0 && list.isLoadingMore && (
              // Next page: a clip-shaped placeholder you can already swipe to
              <section className="relative h-dvh snap-start md:h-full" aria-busy="true">
                <ClipSkeleton />
              </section>
            )}
          </div>

          <div className="hidden flex-col gap-3 md:flex">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t({ en: "Previous clip", km: "ក្លីបមុន" })}
              disabled={active === 0}
              onClick={() => goTo(onScreen.current - 1)}
              className="press border-0 bg-subtle"
            >
              <ChevronUp />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label={t({ en: "Next clip", km: "ក្លីបបន្ទាប់" })}
              disabled={active >= items.length - 1}
              onClick={() => goTo(onScreen.current + 1)}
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

      {loading && (
        <aside className={CLIPS_ASIDE} aria-busy="true">
          <ClipAsideSkeleton />
        </aside>
      )}
      {asideReel && (
        <aside ref={asideRef} aria-label={t({ en: "About this clip", km: "អំពីក្លីបនេះ" })} className={CLIPS_ASIDE}>
          <ClipAside
            key={asideReel.id}
            reel={asideReel}
            signedIn={signedIn}
            onCount={(d) => patch(asideReel.id, (r) => ({ ...r, commentCount: Math.max(0, r.commentCount + d) }))}
          />
        </aside>
      )}

      {/* Phone tabs over the video */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-center pt-[max(14px,env(safe-area-inset-top))] md:hidden">
        <div
          role="tablist"
          aria-label={t({ en: "Clips feed", km: "ព័ត៌មានក្លីប" })}
          className="flex items-center gap-5"
          onKeyDown={(e) => {
            // ←/→ move between the tabs (selection follows focus), like the desktop switch
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
            e.preventDefault()
            const i = tabs.findIndex((x) => x.id === tab)
            const nextTab = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]
            changeTab(nextTab.id)
            e.currentTarget.querySelector<HTMLElement>(`[data-tab-id="${nextTab.id}"]`)?.focus()
          }}
        >
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              data-tab-id={x.id}
              lang={locale}
              onClick={() => changeTab(x.id)}
              aria-selected={tab === x.id}
              tabIndex={tab === x.id ? 0 : -1}
              className={cn(
                "pointer-events-auto relative min-h-11 text-title-m drop-shadow transition-colors duration-micro outline-none focus-visible:shadow-focus",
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
        </div>
        {signedIn && (
          <Link
            href="/clips/upload"
            aria-label={t({ en: "New clip", km: "ក្លីបថ្មី" })}
            className="pointer-events-auto absolute right-4 flex size-10 items-center justify-center rounded-full bg-black/40 text-white"
          >
            <Plus className="size-5" />
          </Link>
        )}
      </div>

      {/* Comments on phones + tablets: own state, so opening / closing it doesn't re-render the feed */}
      <CommentsSheet ref={commentsSheet} items={items} patch={patch} />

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
        <DialogContent size="sm">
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
        <div className="h-[clamp(240px,calc(100dvh-420px),520px)] overflow-y-auto">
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

function EmptyClips({ tab, signedIn, onBrowseForYou }: { tab: Tab; signedIn: boolean; onBrowseForYou: () => void }) {
  const { t } = useLocale()
  return (
    <div className="m-4 animate-fade-in rounded-[24px] bg-surface text-foreground">
      <EmptyState
        icon={tab === "following" ? <Users /> : <Clapperboard />}
        title={
          tab === "following"
            ? t({ en: "Follow people to see their Clips here", km: "តាមដានមនុស្ស ដើម្បីឃើញក្លីបរបស់ពួកគេនៅទីនេះ" })
            : t({ en: "No clips yet", km: "មិនទាន់មានក្លីប" })
        }
        description={
          tab === "following"
            ? t({
                en: "Clips from people you follow show up here. Find someone to follow in For you.",
                km: "ក្លីបពីអ្នកដែលអ្នកតាមដាននឹងបង្ហាញនៅទីនេះ។ រកអ្នកដើម្បីតាមដាននៅ «សម្រាប់អ្នក»។",
              })
            : t({ en: "Be the first to share a short video.", km: "ក្លាយជាអ្នកដំបូងដែលចែករំលែកវីដេអូខ្លី។" })
        }
        action={
          tab === "following" ? (
            <Button className="press" onClick={onBrowseForYou}>
              <Clapperboard /> {t({ en: "Browse For you", km: "មើល «សម្រាប់អ្នក»" })}
            </Button>
          ) : signedIn ? (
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

/** `value`, updated only after it stopped changing for `ms` (first value immediately). */
function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return settled
}

/** Comments for a clip in a bottom sheet (phones + tablets). The sheet paints first with a skeleton;
 *  CommentsPanel mounts in a deferred render right after, and unmounts after the close animation. */
function CommentsSheet({
  ref,
  items,
  patch,
}: {
  ref: React.Ref<{ open: (id: string) => void }>
  items: ReelResponse[]
  patch: (id: string, fn: (r: ReelResponse) => ReelResponse) => void
}) {
  const { t, locale } = useLocale()
  const [id, setId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  useImperativeHandle(ref, () => ({
    open: (next: string) => {
      setId(next)
      setOpen(true)
    },
  }))
  const reel = id ? (items.find((r) => r.id === id) ?? null) : null
  const deferredOpen = useDeferredValue(open)
  return (
    <Sheet open={open && !!reel} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="mx-auto flex h-[78dvh] max-w-[560px] flex-col gap-0 rounded-t-[28px] p-0">
        <SheetTitle lang={locale} className="px-6 pt-5 pb-1 text-title-l">
          {t({ en: "Comments", km: "មតិ" })}
          {reel ? ` · ${compactNumber(reel.commentCount)}` : ""}
        </SheetTitle>
        <SheetDescription className="sr-only">{t({ en: "Comments on this clip", km: "មតិលើក្លីបនេះ" })}</SheetDescription>
        {reel && !deferredOpen && (
          <div className="flex flex-col gap-4 px-6 pt-2" aria-busy="true">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-full" />
                <Skeleton className="h-10 flex-1 rounded-[16px]" />
              </div>
            ))}
          </div>
        )}
        {reel && deferredOpen && (
          <div className="min-h-0 flex-1 animate-fade-in overflow-y-auto px-4 pb-4">
            <CommentsPanel
              kind="reel"
              targetId={reel.id}
              commentsEnabled={reel.commentsEnabled}
              ownsContent={reel.isMine}
              onCountChange={(d) => patch(reel.id, (r) => ({ ...r, commentCount: Math.max(0, r.commentCount + d) }))}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
