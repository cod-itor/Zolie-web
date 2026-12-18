"use client"

/**
 * The home feed: GET /feed/home (signed in) or GET /feed/public (guest), cursor paging with
 * infinite scroll and first-load stagger. Event-driven: the live "feed" queue announces new posts
 * (fetched once, shown behind a "new posts" pill) and removed posts (dropped from every cached list).
 * Without live events, a quiet poll of the first page every 20 s backs the pill instead.
 * One like re-renders only that card: items are memoized and callbacks are stable.
 * The backend has one feed per viewer, so there are no Following / Nearby tabs.
 */
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { ArrowUp, MapPin, PenSquare, Send, Sparkles, UserPlus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { inviteFriends } from "@/lib/invite"
import { useLiveEvents, useRealtime } from "@/lib/realtime/realtime"
import type { FeedTab, PostResponse } from "@/types/api"

import { PostCard } from "./post-card"
import { forgetNewPost, mergeMyNewPosts, useDiscovery, useMyNewPosts, usePostCache } from "./feed-cache"
import { LOW_FOLLOW, SuggestedRow } from "./first-run"
import { newHeadIds, replaceById } from "./post-utils"
import { PostCardSkeleton, PostCardSkeletonItem } from "./skeletons"

const PAGE = 10

// Back navigation to the feed lands where the person was: remember which post was at the top of the screen
// (and how far it was scrolled) when the person clicks away, and put that post back in place after a history
// "back"/"forward" (popstate). Anchoring to the post, not a pixel offset, stays exact even though rows above it
// are only estimated (content-visibility) until they're scrolled back into view.
type Anchor = { y: number; id: string | null; top: number }
const saved: Partial<Record<"home" | "public", Anchor>> = {}
let lastPopState = 0
if (typeof window !== "undefined") window.addEventListener("popstate", () => (lastPopState = Date.now()))
const restoring = (mode: "home" | "public") => (Date.now() - lastPopState < 3000 ? (saved[mode] ?? null) : null)

function useFeedScrollRestore(mode: "home" | "public", ready: boolean) {
  useEffect(() => {
    if (!ready) return
    const at = restoring(mode)
    if (at && at.y) {
      let tries = 0
      const restore = () => {
        const row = at.id ? document.querySelector<HTMLElement>(`[data-feed-row="${CSS.escape(at.id)}"]`) : null
        const y = row ? row.getBoundingClientRect().top + window.scrollY - at.top : at.y
        const max = document.documentElement.scrollHeight - window.innerHeight
        window.scrollTo(0, Math.min(y, max))
        // Content may still be settling (images reserve their boxes, so this converges fast)
        if (Math.abs(window.scrollY - y) > 4 && tries++ < 20) requestAnimationFrame(restore)
      }
      requestAnimationFrame(restore)
    }
    // Record the position when the person is about to leave (a click or Enter on a link), before the
    // next page scrolls the window: the first row still visible below the header, and its offset
    const save = () => {
      let id: string | null = null
      let top = 0
      for (const el of document.querySelectorAll<HTMLElement>("[data-feed-row]")) {
        const r = el.getBoundingClientRect()
        if (r.bottom > 80) {
          id = el.dataset.feedRow ?? null
          top = r.top
          break
        }
      }
      saved[mode] = { y: window.scrollY, id, top }
    }
    const onKey = (e: KeyboardEvent) => e.key === "Enter" && save()
    document.addEventListener("pointerdown", save, true)
    document.addEventListener("keydown", onKey, true)
    return () => {
      document.removeEventListener("pointerdown", save, true)
      document.removeEventListener("keydown", onKey, true)
    }
  }, [mode, ready])
}

// Remembered feed tab, per user (tolerant of blocked storage)
const tabListeners = new Set<() => void>()
const tabKey = (userId: string) => `zolie-feed-tab:${userId}`
function useStoredTab(userId: string | undefined): FeedTab | null {
  return useSyncExternalStore(
    (cb) => {
      tabListeners.add(cb)
      return () => tabListeners.delete(cb)
    },
    () => {
      if (!userId) return null
      try {
        const v = localStorage.getItem(tabKey(userId))
        return v === "for_you" || v === "following" || v === "nearby" ? v : null
      } catch {
        return null
      }
    },
    () => null,
  )
}
function storeTab(userId: string, tab: FeedTab) {
  try {
    localStorage.setItem(tabKey(userId), tab)
  } catch {}
  tabListeners.forEach((l) => l())
}

export function HomeFeed({ mode }: { mode: "home" | "public" }) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  // Tabs need the discovery release. While that check is still in flight, assume it's there (production) so the
  // tab bar and the tab's first page start at once: no 56 px jump when it answers, no wasted untabbed request.
  // Only a backend without discovery drops back to the plain feed with no tab bar.
  const discovery = useDiscovery()
  const stored = useStoredTab(me?.id)
  const tab: FeedTab | null =
    mode === "home" && (discovery.available || discovery.checking)
      ? (stored ?? ((me?.followingCount ?? 0) < LOW_FOLLOW ? "for_you" : "following"))
      : null
  const key = tab ? ([...keys.feedHome, tab] as const) : mode === "home" ? keys.feedHome : keys.feedPublic
  const fetchPage = (cursor: string | null) =>
    mode === "home"
      ? api.feed.home({ cursor, limit: PAGE, ...(tab ? { tab } : {}) })
      : api.feed.public({ cursor, limit: PAGE })
  const list = useCursorList<PostResponse>(key, fetchPage)
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  useFeedScrollRestore(mode, !list.isLoading && list.items.length > 0)

  // My just-created posts stay on top until the server's list has them (any tab but Nearby, any width)
  const myNewPosts = useMyNewPosts()
  const [mountedAt] = useState(() => Date.now())
  // Posts can appear twice when paging overlaps a new post; render each once
  const posts = useMemo(() => {
    const merged = mode === "home" && tab !== "nearby" ? mergeMyNewPosts(list.items, myNewPosts, mountedAt) : list.items
    const seen = new Set<string>()
    return merged.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
  }, [list.items, myNewPosts, mode, tab, mountedAt])

  // Stable handlers, so one changed post re-renders only its own card
  const updateRef = useRef(list.update)
  useEffect(() => {
    updateRef.current = list.update
  })
  const onChange = useCallback((next: PostResponse) => updateRef.current((items) => replaceById(items, next)), [])
  const onRemove = useCallback((id: string) => {
    forgetNewPost(id)
    updateRef.current((items) => items.filter((x) => x.id !== id))
  }, [])

  // Live: new posts are fetched once and wait behind the pill; removed posts leave every cached list
  const live = useLiveEvents()
  const postCache = usePostCache()
  const [incoming, setIncoming] = useState<PostResponse[]>([])
  const asked = useRef(new Set<string>())
  const shown = useMemo(() => new Set(posts.map((p) => p.id)), [posts])
  const shownIds = useRef(shown)
  useEffect(() => {
    shownIds.current = shown
  }, [shown])
  useRealtime("feed", (e) => {
    if (e.type === "post_removed") {
      postCache.remove(e.postId)
      setIncoming((list) => list.filter((p) => p.id !== e.postId))
      return
    }
    if (e.authorId === me?.id || shownIds.current.has(e.postId) || asked.current.has(e.postId)) return
    asked.current.add(e.postId)
    api.posts
      .get(e.postId)
      .then((post) => {
        if (mode === "public" && post.visibility !== "public") return
        setIncoming((list) => (list.some((p) => p.id === post.id) ? list : [post, ...list]))
      })
      .catch(() => {})
  })

  // Fallback without live events: compare a fresh first page with what's on screen
  const head = useApi(
    !live && list.items.length > 0 ? [`${key[0]}-head`, tab] : null,
    () =>
      mode === "home" ? api.feed.home({ limit: PAGE, ...(tab ? { tab } : {}) }) : api.feed.public({ limit: PAGE }),
    { refreshInterval: 20_000, revalidateOnFocus: true, revalidateOnMount: false, dedupingInterval: 5_000 },
  )
  const polled = useMemo(() => {
    if (live || !head.data) return []
    const fresh = new Set(newHeadIds(head.data.items, posts))
    return head.data.items.filter((p) => fresh.has(p.id))
  }, [live, head.data, posts])
  const waiting = (live ? incoming : polled).filter((p) => !shown.has(p.id))
  const [dismissedTop, setDismissedTop] = useState<string | null>(null)
  const showPill = waiting.length > 0 && waiting[0].id !== dismissedTop

  function showNew() {
    setDismissedTop(waiting[0]?.id ?? null)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
    // Put the new posts on top without refetching every loaded page
    const ids = new Set(waiting.map((p) => p.id))
    list.update((items) => [...waiting, ...items.filter((p) => !ids.has(p.id))])
    setIncoming([])
  }

  return (
    <section aria-label={t({ en: "Feed", km: "ព័ត៌មាន" })} className="relative flex flex-col gap-5">
      {tab && me && (
        <SegmentedTabs<FeedTab>
          ariaLabel={t({ en: "Feed", km: "ព័ត៌មាន" })}
          value={tab}
          onChange={(next) => storeTab(me.id, next)}
          controls="feed-list"
          items={[
            { id: "for_you", label: t({ en: "For you", km: "សម្រាប់អ្នក" }), lang: locale },
            { id: "following", label: t({ en: "Following", km: "កំពុងតាមដាន" }), lang: locale },
            { id: "nearby", label: t({ en: "Nearby", km: "ជិតខ្ញុំ" }), lang: locale },
          ]}
        />
      )}
      {showPill && (
        <div className="pointer-events-none sticky top-[72px] z-20 -mb-14 flex justify-center md:top-4">
          <button
            type="button"
            onClick={showNew}
            lang={locale}
            className="pointer-events-auto inline-flex h-9 press animate-slide-up items-center gap-1.5 rounded-full bg-primary px-4 text-label-m text-white shadow-brand outline-none focus-visible:shadow-focus"
          >
            <ArrowUp className="size-4" />
            {waiting.length >= PAGE
              ? t({ en: `${PAGE}+ new posts`, km: `ការបង្ហោះថ្មី ${PAGE}+` })
              : t({
                  en: `${waiting.length} new ${waiting.length === 1 ? "post" : "posts"}`,
                  km: `ការបង្ហោះថ្មី ${waiting.length}`,
                })}
          </button>
        </div>
      )}

      {list.isLoading ? (
        <PostCardSkeleton count={3} />
      ) : list.error && posts.length === 0 ? (
        <InlineError error={list.error} onRetry={() => void list.refresh()} />
      ) : posts.length === 0 ? (
        <FeedEmpty mode={mode} tab={tab} />
      ) : (
        <>
          {posts.map((p, i) => (
            <Fragment key={p.id}>
              <FeedItem post={p} index={i} firstLoad={firstLoad} onChange={onChange} onRemove={onRemove} />
              {/* First run: suggestions after post 3 for low-follow accounts (renders nothing otherwise) */}
              {mode === "home" && i === 2 && <SuggestedRow />}
            </Fragment>
          ))}
          {mode === "home" && posts.length < 3 && <SuggestedRow />}
          <ListFooter
            list={list}
            skeleton={<PostCardSkeletonItem />}
            endLabel={t({ en: "You’re all caught up ✨", km: "អ្នកបានមើលទាំងអស់ហើយ ✨" })}
          />
        </>
      )}
    </section>
  )
}

/** One feed row; re-renders only when its own post (or the first-load flag) changes. */
const FeedItem = memo(function FeedItem({
  post,
  index,
  firstLoad,
  onChange,
  onRemove,
}: {
  post: PostResponse
  index: number
  firstLoad: boolean
  onChange: (p: PostResponse) => void
  onRemove: (id: string) => void
}) {
  const onRemoved = useCallback(() => onRemove(post.id), [onRemove, post.id])
  return (
    // content-visibility: off-screen cards skip layout + paint (long feeds stay smooth); the remembered intrinsic
    // size keeps the scroll height (and back-navigation restore) stable once a card has rendered
    <div
      data-feed-row={post.id}
      style={staggerStyle(index, firstLoad)}
      className={cn(
        "[contain-intrinsic-size:auto_640px] [content-visibility:auto]",
        firstLoad && "animate-enter stagger",
      )}
    >
      <PostCard post={post} priority={index === 0} onChange={onChange} onRemoved={onRemoved} />
    </div>
  )
})

const EMPTY: Record<"for_you" | "following" | "nearby" | "home" | "public", { title: Copy; body: Copy }> = {
  home: {
    title: { en: "Be one of the first on Zolie", km: "ក្លាយជាអ្នកដំបូងៗនៅលើ Zolie" },
    body: {
      en: "Zolie is just getting started. Share your first post, or invite friends to join you.",
      km: "Zolie ទើបតែចាប់ផ្តើម។ ចែករំលែកការបង្ហោះដំបូងរបស់អ្នក ឬអញ្ជើញមិត្តភក្តិមកចូលរួម។",
    },
  },
  for_you: {
    title: { en: "Be one of the first on Zolie", km: "ក្លាយជាអ្នកដំបូងៗនៅលើ Zolie" },
    body: {
      en: "Zolie is just getting started. Share your first post, or invite friends to join you.",
      km: "Zolie ទើបតែចាប់ផ្តើម។ ចែករំលែកការបង្ហោះដំបូងរបស់អ្នក ឬអញ្ជើញមិត្តភក្តិមកចូលរួម។",
    },
  },
  following: {
    title: { en: "No posts from people you follow", km: "មិនមានការបង្ហោះពីអ្នកដែលអ្នកតាមដាន" },
    body: {
      en: "When people you follow share something, it shows up here. Here are a few to start with.",
      km: "ពេលអ្នកដែលអ្នកតាមដានចែករំលែកអ្វីមួយ វានឹងបង្ហាញនៅទីនេះ។",
    },
  },
  nearby: {
    title: { en: "Nothing nearby yet", km: "មិនទាន់មានអ្វីនៅជិតទេ" },
    body: {
      en: "Add your city to your profile, or tag a place when you post, to see what’s happening around you.",
      km: "បន្ថែមទីក្រុងរបស់អ្នកទៅប្រវត្តិរូប ឬដាក់ទីកន្លែងពេលបង្ហោះ ដើម្បីមើលអ្វីដែលកំពុងកើតឡើងជុំវិញអ្នក។",
    },
  },
  public: {
    title: { en: "Your feed is quiet for now", km: "ព័ត៌មានរបស់អ្នកនៅស្ងាត់នៅឡើយ" },
    body: { en: "No public posts yet. Check back soon.", km: "មិនទាន់មានការបង្ហោះសាធារណៈទេ។" },
  },
}

/** Empty feed: a friendly prompt for the tab, plus suggested people for members (never a blank page). */
export function FeedEmpty({ mode, tab = null }: { mode: "home" | "public"; tab?: FeedTab | null }) {
  const { t, locale } = useLocale()
  const copy = EMPTY[mode === "public" ? "public" : (tab ?? "home")]
  return (
    <div className="flex flex-col gap-5">
      <div className="animate-fade-in rounded-[24px] border border-line bg-surface">
        <EmptyState
          icon={tab === "nearby" ? <MapPin /> : tab === "following" ? <UserPlus /> : <Sparkles />}
          title={t(copy.title)}
          description={t(copy.body)}
          action={
            mode === "home" ? (
              <>
                {/* One filled action per state; Invite is the soft one everywhere */}
                {tab === "nearby" ? (
                  <Button asChild className="press">
                    <Link href="/settings/profile" lang={locale}>
                      <MapPin /> {t({ en: "Add your city", km: "បន្ថែមទីក្រុងរបស់អ្នក" })}
                    </Link>
                  </Button>
                ) : tab === "following" ? (
                  <Button asChild className="press">
                    <Link href="/search?type=users" lang={locale}>
                      <UserPlus /> {t({ en: "Find people", km: "ស្វែងរកមនុស្ស" })}
                    </Link>
                  </Button>
                ) : (
                  <Button asChild className="press">
                    <Link href="/create" lang={locale}>
                      <PenSquare /> {t({ en: "Create", km: "បង្កើត" })}
                    </Link>
                  </Button>
                )}
                <Button variant="secondary" className="press" onClick={() => void inviteFriends(t)} lang={locale}>
                  <Send /> {t({ en: "Invite friends", km: "អញ្ជើញមិត្តភក្តិ" })}
                </Button>
              </>
            ) : undefined
          }
        />
      </div>
      {mode === "home" && <SuggestedRow always />}
    </div>
  )
}
