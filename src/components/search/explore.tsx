"use client"

/**
 * Explore (search with an empty query): one chip row (Events, Places, trending #tags, Sneh when set up),
 * then people from what's shown, then a mosaic of posts and Clips (Clips are tall tiles with a play glyph).
 * With the discovery release: GET /explore (+ interest chips from /explore/interests) and GET /users/suggested.
 * Fallback (older servers): GET /feed/public (media posts) + /reels/feed?tab=for_you, people = authors shown.
 * Always: GET /hashtags/trending, /places/popular.
 */
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Calendar, Hash, HeartHandshake, ImagePlus, Images, MapPin, Play } from "lucide-react"
import { cn } from "@/lib/utils"

import { useDiscovery } from "@/components/feed/feed-cache"
import { GridSkeleton } from "@/components/feed/page-skeletons"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { duration } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { ExploreItem, PostResponse, ReelResponse, UserSummaryResponse } from "@/types/api"

type Tile = { kind: "post"; post: PostResponse } | { kind: "clip"; reel: ReelResponse }

const chip =
  "inline-flex h-9 shrink-0 press items-center gap-1.5 rounded-full border px-3.5 text-label-m whitespace-nowrap outline-none transition-colors duration-micro focus-visible:shadow-focus"

/** Posts and Clips interleaved: a Clip after every 4 posts (while there are Clips). */
export function interleave(posts: PostResponse[], reels: ReelResponse[]): Tile[] {
  const out: Tile[] = []
  let r = 0
  posts.forEach((post, i) => {
    out.push({ kind: "post", post })
    if ((i + 1) % 4 === 0 && r < reels.length) out.push({ kind: "clip", reel: reels[r++] })
  })
  while (r < reels.length && out.length < 4) out.push({ kind: "clip", reel: reels[r++] })
  return out
}

/**
 * The only place that reads ExploreItem (its shape is provisional until the discovery contract is published).
 * Posts without media show as tiles only if they have something to show.
 */
export function tilesFromExplore(items: ExploreItem[]): Tile[] {
  const out: Tile[] = []
  for (const it of items) {
    if (it?.type === "post" && it.post && hasMedia(it.post)) out.push({ kind: "post", post: it.post })
    else if (it?.type === "reel" && it.reel && it.reel.status === "ready") out.push({ kind: "clip", reel: it.reel })
  }
  return out
}

const FILLERS: { href: string; label: { en: string; km: string }; icon: typeof Calendar }[] = [
  { href: "/create", label: { en: "Share a post", km: "ចែករំលែកការបង្ហោះ" }, icon: ImagePlus },
  { href: "/events", label: { en: "Browse events", km: "មើលព្រឹត្តិការណ៍" }, icon: Calendar },
]

/** "#food" from an interest name in the current language ("Street food" → "#streetfood", Khmer kept as is). */
export function interestTag(name: string) {
  return `#${name
    .trim()
    .toLowerCase()
    .replace(/[\s·'’-]+/g, "")}`
}

/**
 * Nothing to explore yet (a young network). With an interest chip picked: "post the first #food", which
 * opens Create with the caption prefilled.
 */
function ExploreEmpty({ topic }: { topic: string | null }) {
  const { t, locale } = useLocale()
  const tag = topic ? interestTag(topic) : null
  const href = tag ? `/create?caption=${encodeURIComponent(`${tag} `)}` : "/create"
  return (
    <div className="flex animate-fade-in flex-col items-center gap-3 rounded-[24px] border border-line bg-surface px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-text">
        <ImagePlus className="size-6" />
      </span>
      <p lang={locale} className="text-title-l">
        {tag
          ? t({ en: `Nothing here yet — post the first ${tag}`, km: `មិនទាន់មានអ្វីនៅឡើយ — បង្ហោះ ${tag} ដំបូង` })
          : t({ en: "Nothing here yet — be the first to post", km: "មិនទាន់មានអ្វីនៅឡើយ — ក្លាយជាអ្នកបង្ហោះដំបូង" })}
      </p>
      <p lang={locale} className="max-w-sm text-body-m text-muted-foreground">
        {t({
          en: "Photos and clips people share publicly show up here.",
          km: "រូបថត និងក្លីបដែលមនុស្សចែករំលែកជាសាធារណៈនឹងបង្ហាញនៅទីនេះ។",
        })}
      </p>
      <Link
        href={href}
        lang={locale}
        className="mt-1 inline-flex h-10 press items-center gap-2 rounded-full bg-primary px-[18px] text-label-m text-white outline-none focus-visible:shadow-focus"
      >
        <ImagePlus className="size-4" /> {t({ en: "Create", km: "បង្កើត" })}
      </Link>
    </div>
  )
}

/**
 * Right-edge fade for a horizontal scroller, so a cut-off row reads as "there's more". Off when everything
 * fits or once scrolled to the end.
 */
function useEdgeFade<E extends HTMLElement>() {
  // Callback ref (the row may mount after the first render)
  const [el, setEl] = useState<E | null>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (!el) return
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    check()
    el.addEventListener("scroll", check, { passive: true })
    const ro = new ResizeObserver(check)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      el.removeEventListener("scroll", check)
      ro.disconnect()
    }
  }, [el])
  const mask = "linear-gradient(to right, black calc(100% - 40px), transparent)"
  const style: React.CSSProperties | undefined = more ? { maskImage: mask, WebkitMaskImage: mask } : undefined
  return [setEl, style] as const
}

const hasMedia = (p: PostResponse) =>
  (p.type === "photo" || p.type === "carousel" || p.type === "video") && p.media.some((m) => m.kind !== "audio")

export function Explore() {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const [showPlaces, setShowPlaces] = useState(false)
  const [chipsRef, chipsFade] = useEdgeFade<HTMLElement>()
  const [peopleRef, peopleFade] = useEdgeFade<HTMLElement>()
  const trending = useApi(keys.trendingHashtags, () => api.hashtags.trending())
  const places = useApi(showPlaces ? keys.popularPlaces : null, () => api.places.popular())
  // Discovery release: GET /explore (optionally by interest) + /users/suggested. Otherwise the fallback below.
  const discovery = useDiscovery()
  const [interest, setInterest] = useState<number | null>(null)
  const picked = discovery.interests.find((it) => it.id === interest)
  const topicName = picked ? (locale === "km" && picked.nameKm) || picked.nameEn : null
  const explore = useCursorList<ExploreItem>(discovery.available ? ["explore", interest] : null, (cursor) =>
    api.explore.feed({ cursor, limit: 24, ...(interest !== null ? { interest } : {}) }),
  )
  // Member-only (401 for guests): guests get the authors fallback
  const suggested = useApi(discovery.available && me ? ["users-suggested", 12] : null, () => api.users.suggested(12), {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  })
  const fallback = !discovery.available
  const posts = useCursorList<PostResponse>(fallback ? ["explore-posts"] : null, (cursor) =>
    api.feed.public({ cursor, limit: 21 }),
  )
  const reels = useCursorList<ReelResponse>(fallback ? ["explore-reels"] : null, (cursor) =>
    api.reels.feed("for_you", { cursor, limit: 6 }),
  )
  const firstLoad = useFirstLoad(
    !posts.isLoading && !explore.isLoading && (posts.items.length > 0 || explore.items.length > 0),
  )

  const mediaPosts = useMemo(() => posts.items.filter(hasMedia), [posts.items])
  const readyReels = useMemo(() => reels.items.filter((r) => r.status === "ready"), [reels.items])
  const tiles = useMemo(
    () => (fallback ? interleave(mediaPosts, readyReels) : tilesFromExplore(explore.items)),
    [fallback, mediaPosts, readyReels, explore.items],
  )
  /** The list that pages the mosaic */
  const pager = fallback ? posts : explore
  // With little content (no more pages, under 12 tiles) the mosaic would look broken: go square and fill the row
  const compact = !pager.hasMore && !pager.isLoading && tiles.length > 0 && tiles.length < 12
  const fillers = compact ? FILLERS.slice(0, (3 - (tiles.length % 3)) % 3) : []

  // Keep roughly one Clip per four posts as more posts load
  const { hasMore: reelsMore, isLoadingMore: reelsLoading, loadMore: loadMoreReels } = reels
  useEffect(() => {
    if (reelsMore && !reelsLoading && readyReels.length * 4 < mediaPosts.length) loadMoreReels()
  }, [reelsMore, reelsLoading, readyReels.length, mediaPosts.length, loadMoreReels])

  // People: suggestions when the API has them, else the authors of what's shown
  const authors = useMemo(() => {
    const seen = new Map<string, UserSummaryResponse>()
    for (const tile of tiles) {
      const a = tile.kind === "post" ? tile.post.author : tile.reel.author
      if (a.id !== me?.id && !seen.has(a.id)) seen.set(a.id, a)
    }
    return [...seen.values()].slice(0, 12)
  }, [tiles, me?.id])
  const suggestedPeople = suggested.data?.items.map((x) => x.user) ?? []
  const people = suggestedPeople.length > 0 ? suggestedPeople : authors

  return (
    <div className="mt-4 flex flex-col gap-5">
      {/* One chip row */}
      <nav
        ref={chipsRef}
        style={chipsFade}
        aria-label={t({ en: "Explore", km: "រុករក" })}
        className="-mx-4 scrollbar-none overflow-x-auto px-4"
      >
        <ul className="flex gap-2 py-0.5" lang={locale}>
          <li>
            <Link href="/events" className={cn(chip, "border-line-default bg-surface hover:bg-subtle")}>
              <Calendar className="size-4 text-sun" /> {t({ en: "Events", km: "ព្រឹត្តិការណ៍" })}
            </Link>
          </li>
          <li>
            <button
              type="button"
              aria-expanded={showPlaces}
              onClick={() => setShowPlaces((s) => !s)}
              className={cn(
                chip,
                showPlaces
                  ? "border-primary bg-brand-soft text-on-soft"
                  : "border-line-default bg-surface hover:bg-subtle",
              )}
            >
              <MapPin className="size-4 text-mekong" /> {t({ en: "Places", km: "ទីកន្លែង" })}
            </button>
          </li>
          {discovery.interests.slice(0, 8).map((it) => (
            <li key={it.id}>
              <button
                type="button"
                aria-pressed={interest === it.id}
                onClick={() => setInterest((cur) => (cur === it.id ? null : it.id))}
                lang={locale === "km" && it.nameKm ? "km" : undefined}
                className={cn(
                  chip,
                  interest === it.id
                    ? "border-primary bg-brand-soft text-on-soft"
                    : "border-line-default bg-surface hover:bg-subtle",
                )}
              >
                {(locale === "km" && it.nameKm) || it.nameEn}
              </button>
            </li>
          ))}
          {me?.dating?.status && (
            <li>
              <Link href="/sneh" className={cn(chip, "border-line-default bg-surface hover:bg-subtle")}>
                <HeartHandshake className="size-4 text-pink" /> {t({ en: "Sneh", km: "ស្នេហ៍" })}
              </Link>
            </li>
          )}
          {trending.isLoading && !trending.data
            ? Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-9 w-24 rounded-full" />
                </li>
              ))
            : (trending.data ?? []).slice(0, 8).map((h) => (
                <li key={h.tag}>
                  <Link
                    href={`/tag/${encodeURIComponent(h.tag)}`}
                    lang={/[ក-៿]/.test(h.tag) ? "km" : undefined}
                    className={cn(chip, "border-line-default bg-surface hover:bg-subtle")}
                  >
                    <Hash className="size-4 text-brand-text" />
                    {h.tag}
                  </Link>
                </li>
              ))}
        </ul>
      </nav>

      {/* Places (opened from the chip) */}
      {showPlaces && (
        <div className="animate-fade-in">
          <ul className="flex flex-wrap gap-2" aria-label={t({ en: "Popular places", km: "ទីកន្លែងពេញនិយម" })}>
            {(places.data ?? []).map((p) => (
              <li key={p.id}>
                <Link
                  href={`/place/${p.id}?name=${encodeURIComponent(p.nameEn)}`}
                  className="inline-flex h-9 press items-center gap-1.5 rounded-full bg-subtle px-3.5 text-label-m outline-none hover:bg-pressed focus-visible:shadow-focus"
                >
                  {p.nameEn}
                  {p.nameKm && (
                    <span lang="km" className="font-khmer text-faint">
                      {p.nameKm}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* People */}
      {people.length > 0 && (
        <section
          ref={peopleRef}
          style={peopleFade}
          aria-label={t({ en: "People", km: "មនុស្ស" })}
          className="-mx-4 scrollbar-none overflow-x-auto px-4"
        >
          <ul className="flex gap-3">
            {people.map((u) => (
              <li key={u.id} className="animate-fade-in">
                <Link
                  href={`/u/${u.username}`}
                  onMouseEnter={() => prefetch(keys.profile(u.username), () => api.users.profile(u.username))}
                  className="flex w-[84px] flex-col items-center gap-1.5 rounded-[16px] p-1 outline-none focus-visible:shadow-focus"
                >
                  <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={60} />
                  <span className="w-full truncate text-center text-label-s" title={u.displayName}>
                    {u.displayName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Mosaic */}
      {pager.isLoading ? (
        <MosaicSkeleton />
      ) : pager.error && tiles.length === 0 ? (
        <InlineError error={pager.error} onRetry={() => void pager.refresh()} />
      ) : (
        <>
          {tiles.length === 0 && !pager.hasMore && <ExploreEmpty topic={topicName} />}
          <ul
            className="grid grid-flow-dense grid-cols-3 gap-1 sm:gap-2"
            aria-label={t({ en: "Posts and clips", km: "ការបង្ហោះ និងក្លីប" })}
          >
            {tiles.map((tile, i) =>
              tile.kind === "post" ? (
                <PostMosaicTile
                  key={`p-${tile.post.id}`}
                  post={tile.post}
                  priority={i < 3}
                  style={staggerStyle(i, firstLoad)}
                />
              ) : (
                <ClipMosaicTile
                  key={`c-${tile.reel.id}`}
                  reel={tile.reel}
                  tall={!compact}
                  style={staggerStyle(i, firstLoad)}
                />
              ),
            )}
            {/* Few items: square tiles only, and the last row is completed with soft prompts (no ragged rows) */}
            {fillers.map((f) => (
              <li key={f.href} className="aspect-square animate-fade-in">
                <Link
                  href={f.href}
                  lang={locale}
                  className="flex size-full flex-col items-center justify-center gap-2 rounded-[6px] border-2 border-dashed border-line-default p-2 text-center text-label-s text-muted-foreground outline-none hover:bg-subtle focus-visible:shadow-focus sm:rounded-[12px] sm:text-label-m"
                >
                  <f.icon className="size-5 text-brand-text" aria-hidden="true" />
                  {t(f.label)}
                </Link>
              </li>
            ))}
          </ul>
          <ListFooter list={pager} skeleton={<GridSkeleton count={3} />} />
        </>
      )}
    </div>
  )
}

function PostMosaicTile({
  post,
  priority,
  style,
}: {
  post: PostResponse
  priority?: boolean
  style?: React.CSSProperties
}) {
  const { mutate } = useSWRConfig()
  const first = post.media.find((m) => m.kind !== "audio")!
  const warm = () => void mutate(keys.post(post.id), post, { revalidate: false })
  return (
    <li style={style} className={cn("aspect-square", style && "animate-enter stagger")}>
      <Link
        href={`/post/${post.id}`}
        onMouseEnter={warm}
        onFocus={warm}
        onTouchStart={warm}
        aria-label={post.caption?.slice(0, 80) || post.author.displayName}
        className="group relative block size-full overflow-hidden rounded-[6px] bg-subtle outline-none focus-visible:shadow-focus sm:rounded-[12px]"
      >
        {first.kind === "video" ? (
          first.url ? (
            <video src={first.url} muted playsInline preload="metadata" className="size-full object-cover" />
          ) : null
        ) : (
          <RemoteImage
            src={first.url}
            alt={first.altText ?? ""}
            fill
            priority={priority}
            sizes="(min-width: 768px) 220px, 33vw"
            className="object-cover transition-transform duration-large ease-enter group-hover:scale-105"
          />
        )}
        {(post.type === "carousel" || post.type === "video") && (
          <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
            {post.type === "carousel" ? <Images className="size-3" /> : <Play className="size-3 fill-current" />}
          </span>
        )}
      </Link>
    </li>
  )
}

function ClipMosaicTile({
  reel,
  style,
  tall = true,
}: {
  reel: ReelResponse
  style?: React.CSSProperties
  tall?: boolean
}) {
  const { t } = useLocale()
  return (
    <li style={style} className={cn(tall ? "row-span-2" : "aspect-square", style && "animate-enter stagger")}>
      <Link
        href={`/clips?id=${reel.id}`}
        onMouseEnter={() => prefetch(keys.reel(reel.id), () => api.reels.get(reel.id))}
        aria-label={reel.caption?.slice(0, 80) || t({ en: "Clip", km: "ក្លីប" })}
        className="group relative block size-full overflow-hidden rounded-[6px] bg-black outline-none focus-visible:shadow-focus sm:rounded-[12px]"
      >
        {reel.thumbnailUrl ? (
          <RemoteImage
            src={reel.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 768px) 220px, 33vw"
            className="object-cover transition-transform duration-large ease-enter group-hover:scale-105"
          />
        ) : (
          <span className="absolute inset-0 bg-sunrise" />
        )}
        <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.65))] p-2 pt-8 text-label-s text-white">
          <Play className="size-3.5 fill-current" aria-hidden="true" />
          {duration(reel.durationMs)}
        </span>
      </Link>
    </li>
  )
}

export function MosaicSkeleton() {
  return (
    <ul className="grid grid-flow-dense grid-cols-3 gap-1 sm:gap-2" aria-busy="true">
      {Array.from({ length: 12 }, (_, i) => (
        <li key={i} className={i === 4 ? "row-span-2" : "aspect-square"}>
          <Skeleton className="size-full rounded-[6px] sm:rounded-[12px]" />
        </li>
      ))}
    </ul>
  )
}
