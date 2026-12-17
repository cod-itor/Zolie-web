"use client"

/**
 * Search = Explore. An empty query shows Explore (chips, people, mosaic of posts and Clips).
 * Typing shows results tabs Top · People · Tags · Places over GET /search (cursor paging, debounced
 * input, state kept in the URL so back/forward and shared links work). Top = the first people + posts.
 */
import { RowSkeleton, RowsSkeleton } from "@/components/feed/page-skeletons"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronRight, Hash, Loader2, MapPin, Search, SearchX, X } from "lucide-react"

import { PostCard } from "@/components/feed/post-card"
import { replaceById } from "@/components/feed/post-utils"
import { useDebounced } from "@/components/feed/feed-cache"
import { PostCardSkeleton, PostCardSkeletonItem } from "@/components/feed/skeletons"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { api, type SearchResult, type SearchType } from "@/lib/api"
import { prefetch, useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { fullNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { HashtagResponse, PlaceResponse, PostResponse, ReelResponse, UserSummaryResponse } from "@/types/api"

import { GridSkeleton, ReelGrid } from "./collection-header"
import { Explore } from "./explore"

type Tab = "top" | "users" | "hashtags" | "places"

const TABS: { id: Tab; label: Copy }[] = [
  { id: "top", label: { en: "Top", km: "កំពូល" } },
  { id: "users", label: { en: "People", km: "មនុស្ស" } },
  { id: "hashtags", label: { en: "Tags", km: "ស្លាក" } },
  { id: "places", label: { en: "Places", km: "ទីកន្លែង" } },
]

const isTab = (v: string | null): v is Tab => TABS.some((x) => x.id === v)
/** Old links (?type=posts / reels) land on Top */
const tabFromUrl = (v: string | null): Tab => (isTab(v) ? v : "top")

export function SearchView() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const urlType = params.get("type")
  const [type, setType] = useState<Tab>(tabFromUrl(urlType))
  const [query, setQuery] = useState(params.get("q") ?? "")
  const q = useDebounced(query.trim(), 350)

  function syncUrl(nextQ: string, nextType: Tab) {
    const sp = new URLSearchParams()
    if (nextQ) sp.set("q", nextQ)
    if (nextType !== "top") sp.set("type", nextType)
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

  function pickType(next: Tab) {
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
            <SegmentedTabs<Tab>
              ariaLabel={t({ en: "Result type", km: "ប្រភេទលទ្ធផល" })}
              value={type}
              onChange={pickType}
              controls="search-results"
              items={TABS.map((x) => ({ id: x.id, label: t(x.label), lang: locale }))}
            />
          </div>
          <div id="search-results" role="tabpanel" className="mt-4">
            {type === "top" && <TopPeople q={q} />}
            <Results key={`${type}:${q}`} q={q} type={type === "top" ? "posts" : type} top={type === "top"} />
          </div>
        </>
      ) : (
        <Explore />
      )}
    </>
  )
}

function Results({ q, type, top = false }: { q: string; type: SearchType; top?: boolean }) {
  const { t, locale } = useLocale()
  // Top tab: the people above share this query (same key as TopPeople), so the empty state can account for them
  const people = useApi(top ? ["search", "users", q, "top"] : null, () => api.search(q, "users", { limit: 3 }))
  const hasPeople = (people.data?.items.length ?? 0) > 0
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
  if (list.items.length === 0 && top && (hasPeople || people.isLoading)) {
    return hasPeople ? (
      <p lang={locale} className="animate-fade-in px-2 text-body-s text-muted-foreground">
        {t({ en: "No posts match this search.", km: "គ្មានការបង្ហោះត្រូវនឹងការស្វែងរកនេះទេ។" })}
      </p>
    ) : null
  }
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
      <ListFooter
        list={list}
        skeleton={
          type === "posts" ? (
            <PostCardSkeletonItem />
          ) : type === "reels" ? (
            <GridSkeleton count={4} tall />
          ) : (
            <RowSkeleton />
          )
        }
      />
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
        <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={48} />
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

/** Top tab: the first few people matching, above the posts. */
function TopPeople({ q }: { q: string }) {
  const { t } = useLocale()
  const res = useApi(["search", "users", q, "top"], () => api.search(q, "users", { limit: 3 }))
  const people = res.data?.items ?? []
  if (res.isLoading) return <RowsSkeleton count={2} />
  if (people.length === 0) return null
  return (
    <section aria-label={t({ en: "People", km: "មនុស្ស" })} className="mb-5">
      <ul className="flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-2">
        {people.map((u) => (
          <UserRow key={u.id} user={u} />
        ))}
      </ul>
    </section>
  )
}
