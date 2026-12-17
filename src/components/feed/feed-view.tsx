"use client"

/**
 * The home feed: GET /feed/home (signed in) or GET /feed/public (guest), cursor paging with
 * infinite scroll, first-load stagger, and a "new posts" pill backed by a quiet poll of the
 * first page (every 20 s while the tab is visible). The backend has one feed per viewer, so
 * there are no Following / Nearby tabs.
 */
import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUp, Compass, Search, UserPlus } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useLocale } from "@/lib/i18n/locale"
import type { PostResponse } from "@/types/api"

import { PostCard } from "./post-card"
import { newHeadIds, replaceById } from "./post-utils"
import { PostCardSkeleton } from "./skeletons"

const PAGE = 10

export function HomeFeed({ mode }: { mode: "home" | "public" }) {
  const { t, locale } = useLocale()
  const key = mode === "home" ? keys.feedHome : keys.feedPublic
  const fetchPage = (cursor: string | null) =>
    mode === "home" ? api.feed.home({ cursor, limit: PAGE }) : api.feed.public({ cursor, limit: PAGE })
  const list = useCursorList<PostResponse>(key, fetchPage)
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)

  // Posts can appear twice when paging overlaps a new post; render each once
  const posts = useMemo(() => {
    const seen = new Set<string>()
    return list.items.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
  }, [list.items])

  // "New posts" pill: compare a fresh first page with what's on screen
  const head = useApi(
    list.items.length > 0 ? [`${key[0]}-head`] : null,
    () => (mode === "home" ? api.feed.home({ limit: PAGE }) : api.feed.public({ limit: PAGE })),
    { refreshInterval: 20_000, revalidateOnFocus: true, revalidateOnMount: false, dedupingInterval: 5_000 },
  )
  const fresh = head.data ? newHeadIds(head.data.items, posts) : []
  const [dismissedTop, setDismissedTop] = useState<string | null>(null)
  const showPill = fresh.length > 0 && fresh[0] !== dismissedTop

  function showNew() {
    setDismissedTop(fresh[0] ?? null)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
    // Put the new posts on top without refetching every loaded page
    const incoming = head.data?.items.filter((p) => fresh.includes(p.id)) ?? []
    list.update((items) => [...incoming, ...items.filter((p) => !fresh.includes(p.id))])
  }

  return (
    <section aria-label={t({ en: "Feed", km: "ព័ត៌មាន" })} className="relative flex flex-col gap-5">
      {showPill && (
        <div className="pointer-events-none sticky top-[72px] z-20 -mb-14 flex justify-center md:top-4">
          <button
            type="button"
            onClick={showNew}
            lang={locale}
            className="pointer-events-auto inline-flex h-9 press animate-slide-up items-center gap-1.5 rounded-full bg-primary px-4 text-label-m text-white shadow-brand outline-none focus-visible:shadow-focus"
          >
            <ArrowUp className="size-4" />
            {fresh.length >= PAGE
              ? t({ en: `${PAGE}+ new posts`, km: `ការបង្ហោះថ្មី ${PAGE}+` })
              : t({
                  en: `${fresh.length} new ${fresh.length === 1 ? "post" : "posts"}`,
                  km: `ការបង្ហោះថ្មី ${fresh.length}`,
                })}
          </button>
        </div>
      )}

      {list.isLoading ? (
        <PostCardSkeleton count={3} />
      ) : list.error && posts.length === 0 ? (
        <InlineError error={list.error} onRetry={() => void list.refresh()} />
      ) : posts.length === 0 ? (
        <FeedEmpty mode={mode} />
      ) : (
        <>
          {posts.map((p, i) => (
            <div
              key={p.id}
              style={staggerStyle(i, firstLoad)}
              className={firstLoad ? "animate-enter stagger" : undefined}
            >
              <PostCard
                post={p}
                priority={i === 0}
                onChange={(next) => list.update((items) => replaceById(items, next))}
                onRemoved={() => list.update((items) => items.filter((x) => x.id !== p.id))}
              />
            </div>
          ))}
          <ListFooter list={list} endLabel={t({ en: "You’re all caught up ✨", km: "អ្នកបានមើលទាំងអស់ហើយ ✨" })} />
        </>
      )}
    </section>
  )
}

export function FeedEmpty({ mode }: { mode: "home" | "public" }) {
  const { t } = useLocale()
  return (
    <div className="animate-fade-in rounded-[24px] border border-line bg-surface">
      <EmptyState
        icon={<Compass />}
        title={t({ en: "Your feed is quiet for now", km: "ព័ត៌មានរបស់អ្នកនៅស្ងាត់នៅឡើយ" })}
        description={
          mode === "home"
            ? t({
                en: "Follow a few people or share your first post and this fills up with what’s happening around Cambodia.",
                km: "តាមដានមនុស្សពីរបីនាក់ ឬចែករំលែកការបង្ហោះដំបូងរបស់អ្នក។",
              })
            : t({ en: "No public posts yet. Check back soon.", km: "មិនទាន់មានការបង្ហោះសាធារណៈទេ។" })
        }
        action={
          mode === "home" ? (
            <>
              <Button asChild className="press">
                <Link href="/search?type=users">
                  <UserPlus /> {t({ en: "Find people", km: "ស្វែងរកមនុស្ស" })}
                </Link>
              </Button>
              <Button variant="outline" asChild className="press">
                <Link href="/search">
                  <Search /> {t({ en: "Explore", km: "រុករក" })}
                </Link>
              </Button>
            </>
          ) : undefined
        }
      />
    </div>
  )
}
