"use client"

/**
 * Search: GET /search?q=&type=users|posts|reels|hashtags|places with cursor paging (debounced input,
 * state kept in the URL so back/forward and shared links work). With no query it shows trending
 * hashtags (GET /hashtags/trending) and popular places (GET /places/popular).
 */
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronRight, Hash, Loader2, MapPin, Search, SearchX, TrendingUp, X } from "lucide-react"

import { PostCard } from "@/components/feed/post-card"
import { replaceById } from "@/components/feed/post-utils"
import { useDebounced } from "@/components/feed/feed-cache"
import { PostCardSkeleton } from "@/components/feed/skeletons"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { api, type SearchResult, type SearchType } from "@/lib/api"
import { prefetch, useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { fullNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { HashtagResponse, PlaceResponse, PostResponse, ReelResponse, UserSummaryResponse } from "@/types/api"

import { GridSkeleton, ReelGrid } from "./collection-header"

const TYPES: { id: SearchType; label: Copy }[] = [
  { id: "users", label: { en: "People", km: "មនុស្ស" } },
  { id: "posts", label: { en: "Posts", km: "ការបង្ហោះ" } },
  { id: "reels", label: { en: "Clips", km: "ក្លីប" } },
  { id: "hashtags", label: { en: "Hashtags", km: "ហាសថេក" } },
  { id: "places", label: { en: "Places", km: "ទីកន្លែង" } },
]

const isType = (v: string | null): v is SearchType => TYPES.some((x) => x.id === v)

export function SearchView() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const urlType = params.get("type")
  const [type, setType] = useState<SearchType>(isType(urlType) ? urlType : "users")
  const [query, setQuery] = useState(params.get("q") ?? "")
  const q = useDebounced(query.trim(), 350)

  function syncUrl(nextQ: string, nextType: SearchType) {
    const sp = new URLSearchParams()
    if (nextQ) sp.set("q", nextQ)
    if (nextType !== "users") sp.set("type", nextType)
    const qs = sp.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  // Keep the URL in step with the debounced query
  const latest = useRef({ type, syncUrl })
  useEffect(() => {
    latest.current = { type, syncUrl }
  })
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    latest.current.syncUrl(q, latest.current.type)
  }, [q])

  function pickType(next: SearchType) {
    setType(next)
    syncUrl(q, next)
  }

  return (
    <>
      <h1 lang={locale} className="hidden text-h1 md:block">
        {t({ en: "Search", km: "ស្វែងរក" })}
      </h1>
      <label className="mt-0 flex h-12 items-center gap-2.5 rounded-full border border-line bg-surface px-4 transition-shadow focus-within:border-primary focus-within:shadow-focus md:mt-5">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">{t({ en: "Search Zolie", km: "ស្វែងរកក្នុង Zolie" })}</span>
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t({ en: "Search people, posts, #hashtags, places", km: "ស្វែងរកមនុស្ស ការបង្ហោះ #ហាសថេក ទីកន្លែង" })}
          lang={/[ក-៿]/.test(query) ? "km" : locale}
          className="min-w-0 flex-1 bg-transparent text-body-l outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {query !== q.trim() && query.trim() ? (
          <Loader2 className="size-4 animate-spin text-faint" aria-hidden="true" />
        ) : query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t({ en: "Clear", km: "សម្អាត" })}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-subtle"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </label>

      {q ? (
        <>
          <div className="-mx-4 mt-4 scrollbar-none overflow-x-auto px-4">
            <SegmentedTabs<SearchType>
              ariaLabel={t({ en: "Result type", km: "ប្រភេទលទ្ធផល" })}
              value={type}
              onChange={pickType}
              controls="search-results"
              items={TYPES.map((x) => ({ id: x.id, label: t(x.label), lang: locale }))}
            />
          </div>
          <div id="search-results" role="tabpanel" className="mt-4">
            <Results key={`${type}:${q}`} q={q} type={type} />
          </div>
        </>
      ) : (
        <Discover />
      )}
    </>
  )
}

function Results({ q, type }: { q: string; type: SearchType }) {
  const { t } = useLocale()
  const list = useCursorList<SearchResult[SearchType]>(["search", type, q], (cursor) =>
    api.search(q, type, { cursor, limit: type === "reels" ? 16 : 20 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)

  if (list.isLoading) {
    if (type === "posts") return <PostCardSkeleton count={2} />
    if (type === "reels") return <GridSkeleton count={8} tall />
    return <RowsSkeleton />
  }
  if (list.error && list.items.length === 0)
    return <InlineError error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0) {
    return (
      <div className="animate-fade-in rounded-[24px] border border-line bg-surface">
        <EmptyState
          icon={<SearchX />}
          title={t({ en: `No results for “${q}”`, km: `គ្មានលទ្ធផលសម្រាប់ “${q}”` })}
          description={t({ en: "Check the spelling or try another word.", km: "ពិនិត្យអក្ខរាវិរុទ្ធ ឬសាកល្បងពាក្យផ្សេង។" })}
        />
      </div>
    )
  }

  return (
    <>
      {type === "users" && (
        <ul className="flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-2">
          {(list.items as UserSummaryResponse[]).map((u, i) => (
            <UserRow key={u.id} user={u} style={staggerStyle(i, firstLoad)} />
          ))}
        </ul>
      )}
      {type === "posts" && (
        <div className="flex flex-col gap-5">
          {(list.items as PostResponse[]).map((p, i) => (
            <div
              key={p.id}
              style={staggerStyle(i, firstLoad)}
              className={firstLoad ? "animate-enter stagger" : undefined}
            >
              <PostCard
                post={p}
                priority={i === 0}
                onChange={(next) => list.update((items) => replaceById(items as PostResponse[], next))}
                onRemoved={() => list.update((items) => (items as PostResponse[]).filter((x) => x.id !== p.id))}
              />
            </div>
          ))}
        </div>
      )}
      {type === "reels" && <ReelGrid reels={list.items as ReelResponse[]} firstLoad={firstLoad} />}
      {type === "hashtags" && (
        <ul className="flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-2">
          {(list.items as HashtagResponse[]).map((h, i) => (
            <HashtagRow key={h.tag} tag={h} style={staggerStyle(i, firstLoad)} />
          ))}
        </ul>
      )}
      {type === "places" && (
        <ul className="flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-2">
          {(list.items as PlaceResponse[]).map((p, i) => (
            <PlaceRow key={p.id} place={p} style={staggerStyle(i, firstLoad)} />
          ))}
        </ul>
      )}
      <ListFooter list={list} />
    </>
  )
}

const rowClass =
  "flex items-center gap-3 rounded-[18px] p-2.5 outline-none transition-colors duration-micro hover:bg-subtle focus-visible:shadow-focus"

function UserRow({ user: u, style }: { user: UserSummaryResponse; style?: React.CSSProperties }) {
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link
        href={`/u/${u.username}`}
        onMouseEnter={() => prefetch(keys.profile(u.username), () => api.users.profile(u.username))}
        onFocus={() => prefetch(keys.profile(u.username), () => api.users.profile(u.username))}
        className={rowClass}
      >
        <UserAvatar src={u.avatarUrl} alt="" size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-title-s">{u.displayName}</span>
          <span className="block truncate text-body-s text-faint">@{u.username}</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

function HashtagRow({ tag: h, style }: { tag: HashtagResponse; style?: React.CSSProperties }) {
  const { t, locale } = useLocale()
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link href={`/tag/${encodeURIComponent(h.tag)}`} className={rowClass}>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-text">
          <Hash className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span lang={/[ក-៿]/.test(h.tag) ? "km" : undefined} className="block truncate text-title-s">
            #{h.tag}
          </span>
          <span lang={locale} className="block text-body-s text-faint">
            {t({
              en: `${fullNumber(h.postCount)} ${h.postCount === 1 ? "post" : "posts"}`,
              km: `${fullNumber(h.postCount)} ការបង្ហោះ`,
            })}
          </span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

function PlaceRow({ place: p, style }: { place: PlaceResponse; style?: React.CSSProperties }) {
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link href={`/place/${p.id}?name=${encodeURIComponent(p.nameEn)}`} className={rowClass}>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-subtle text-brand-text">
          <MapPin className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-title-s">{p.nameEn}</span>
          {p.nameKm && (
            <span lang="km" className="block truncate font-khmer text-body-s text-faint">
              {p.nameKm}
            </span>
          )}
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

function Discover() {
  const { t, locale } = useLocale()
  const trending = useApi(keys.trendingHashtags, () => api.hashtags.trending())
  const places = useApi(keys.popularPlaces, () => api.places.popular())
  const firstLoad = useFirstLoad(!!trending.data)
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section aria-labelledby="trending-h" className="rounded-[24px] border border-line bg-surface p-2">
        <h2 id="trending-h" lang={locale} className="flex items-center gap-2 px-3 pt-3 pb-2 text-title-l">
          <TrendingUp className="size-5 text-brand-text" /> {t({ en: "Trending", km: "កំពុងពេញនិយម" })}
        </h2>
        {trending.isLoading ? (
          <RowsSkeleton bare />
        ) : trending.error && !trending.data ? (
          <InlineError compact error={trending.error} onRetry={() => void trending.mutate()} className="m-2" />
        ) : (trending.data ?? []).length === 0 ? (
          <p lang={locale} className="px-3 pb-4 text-body-s text-muted-foreground">
            {t({ en: "Nothing trending right now.", km: "មិនមានអ្វីកំពុងពេញនិយមនៅពេលនេះទេ។" })}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {trending.data!.map((h, i) => (
              <HashtagRow key={h.tag} tag={h} style={staggerStyle(i, firstLoad)} />
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="places-h" className="rounded-[24px] border border-line bg-surface p-2">
        <h2 id="places-h" lang={locale} className="flex items-center gap-2 px-3 pt-3 pb-2 text-title-l">
          <MapPin className="size-5 text-brand-text" /> {t({ en: "Popular places", km: "ទីកន្លែងពេញនិយម" })}
        </h2>
        {places.isLoading ? (
          <RowsSkeleton bare />
        ) : places.error && !places.data ? (
          <InlineError compact error={places.error} onRetry={() => void places.mutate()} className="m-2" />
        ) : (
          <ul className="flex flex-wrap gap-2 px-3 pb-3">
            {(places.data ?? []).map((p, i) => (
              <li
                key={p.id}
                style={staggerStyle(i, firstLoad)}
                className={firstLoad ? "animate-scale-in stagger" : undefined}
              >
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
        )}
      </section>
    </div>
  )
}

function RowsSkeleton({ bare = false }: { bare?: boolean }) {
  return (
    <div
      className={
        bare ? "flex flex-col gap-1 p-2" : "flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-3"
      }
      aria-busy="true"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-40 rounded-full" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
