"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Clock, Hash, MapPin, Play, Search, SearchX, X } from "lucide-react"

import { FollowButton } from "@/components/profile/follow-button"
import { EmptyState } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { compactNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import { av, photo } from "@/mocks/users"
import type { HashtagResponse, Place, ReelResponse } from "@/types/api"

const TABS = ["people", "posts", "clips", "hashtags", "places"] as const
type Tab = (typeof TABS)[number]

const PEOPLE = [
  {
    id: "s1",
    name: "Visal Rath",
    username: "visal.rides",
    sub: "Kampot · 18.2K followers",
    img: av("visal"),
    ring: true,
  },
  {
    id: "s2",
    name: "Kampot Pepper Co.",
    username: "kampotpepper",
    sub: "Business · 6.1K",
    img: av("malis"),
    state: "following",
  },
  { id: "s3", name: "Kanha Ouk", username: "kanha.kampot", sub: "Followed by Dara", img: av("dara") },
  {
    id: "s4",
    name: "Kampot Riverside",
    username: "kampot.riverside",
    sub: "Guesthouse",
    img: av("bopha"),
    state: "requested",
  },
  { id: "s5", name: "Sophal Kong", username: "sophal.k", sub: "Kampot · 820 followers", img: av("chanthy") },
  { id: "s6", name: "Kampot Runners", username: "kampotrun", sub: "Group · 2.3K", img: av("nary") },
  { id: "s7", name: "Dara Pich", username: "dara.pp", sub: "Siem Reap · 18.2K followers", img: av("dara") },
  { id: "s8", name: "Chanthy Eats", username: "chanthy.eats", sub: "Food · 24.8K followers", img: av("chanthy") },
]
const POSTS = ["kampot-boats", "kampot-sunset", "waterfall-1", "bamboo-road", "sunset-water", "beach"]
const RECENT = ["kampot", "#BonOmTouk", "dara.pp", "kuy teav near me"]

/** Search with tabs (Figma: Search · People / Posts / Clips / Hashtags / Places + Recent/Empty). */
export function SearchView({
  hashtags,
  places,
  reels,
}: {
  hashtags: HashtagResponse[]
  places: Place[]
  reels: ReelResponse[]
}) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [q, setQ] = useState(params.get("q") ?? "")
  const tab = (TABS.includes(params.get("tab") as Tab) ? params.get("tab") : "people") as Tab

  // keep the URL in sync (shareable, back button works)
  useEffect(() => {
    const t = setTimeout(() => {
      const sp = new URLSearchParams(params)
      if (q) sp.set("q", q)
      else sp.delete("q")
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false })
    }, 250)
    return () => clearTimeout(t)
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const setTab = (t: Tab) => {
    const sp = new URLSearchParams(params)
    sp.set("tab", t)
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false })
  }

  const needle = q.trim().toLowerCase().replace(/^#/, "")
  const results = useMemo(
    () => ({
      people: PEOPLE.filter((p) => !needle || `${p.name} ${p.username} ${p.sub}`.toLowerCase().includes(needle)),
      posts: needle ? POSTS : POSTS,
      clips: reels,
      hashtags: hashtags.filter((h) => !needle || h.tag.toLowerCase().includes(needle)),
      places: places.filter((p) => !needle || `${p.nameEn} ${p.nameKm} ${p.province}`.toLowerCase().includes(needle)),
    }),
    [needle, hashtags, places, reels],
  )
  const count = results[tab].length

  return (
    <>
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 shadow-xs focus-within:border-primary focus-within:shadow-focus"
      >
        <Search className="size-5 text-muted-foreground" />
        <label htmlFor="search-q" className="sr-only">
          Search people, places, #tags
        </label>
        <input
          id="search-q"
          type="search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search people, places, #tags"
          className="min-w-0 flex-1 bg-transparent text-body-l outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQ("")}
            className="flex size-7 items-center justify-center rounded-full bg-subtle"
          >
            <X className="size-4" />
          </button>
        )}
      </form>

      {!q && (
        <section aria-labelledby="recent-h" className="mt-6">
          <div className="flex items-center justify-between">
            <h2 id="recent-h" className="text-title-m">
              Recent
            </h2>
            <button type="button" className="text-label-m text-brand-text hover:underline">
              Clear all
            </button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {RECENT.map((r) => (
              <li key={r}>
                <button
                  type="button"
                  onClick={() => setQ(r)}
                  className="flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-label-m hover:bg-subtle"
                >
                  <Clock className="size-4 text-muted-foreground" /> {r}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div
        role="tablist"
        aria-label="Result types"
        className="mt-6 scrollbar-none flex gap-1 overflow-x-auto border-b border-line"
      >
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px h-11 shrink-0 border-b-2 px-2.5 text-title-s capitalize",
              tab === t ? "border-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-4">
        {count === 0 ? (
          <div className="rounded-[24px] border border-line bg-surface">
            <EmptyState
              icon={<SearchX />}
              title={`No results for “${q}”`}
              description="Check the spelling, try Khmer or English, or search a nearby province."
              action={
                <Button variant="outline" onClick={() => setQ("")}>
                  Clear search
                </Button>
              }
            />
          </div>
        ) : tab === "people" ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {results.people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3.5">
                <UserAvatar src={p.img} alt="" size={44} ring={p.ring ? "story" : "none"} />
                <Link href={`/u/${p.username}`} className="min-w-0 flex-1">
                  <span className="block truncate text-title-s hover:underline">{p.name}</span>
                  <span className="block truncate text-caption text-faint">
                    @{p.username} · {p.sub}
                  </span>
                </Link>
                {p.state === "following" ? (
                  <FollowButton userId={p.id} name={p.name} initial size="sm" />
                ) : p.state === "requested" ? (
                  <Button size="sm" variant="outline">
                    Requested
                  </Button>
                ) : (
                  <FollowButton userId={p.id} name={p.name} size="sm" />
                )}
              </li>
            ))}
          </ul>
        ) : tab === "posts" ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {results.posts.map((img) => (
              <li key={img}>
                <Link href="/post/p_video" className="relative block aspect-square overflow-hidden rounded-[18px]">
                  <Image
                    src={photo(img)}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 200px, 50vw"
                    className="object-cover transition-transform hover:scale-105"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : tab === "clips" ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {results.clips.map((r) => (
              <li key={r.id}>
                <Link href="/clips" className="relative block aspect-[9/16] overflow-hidden rounded-[18px]">
                  <Image src={r.coverUrl} alt="" fill sizes="(min-width: 640px) 160px, 50vw" className="object-cover" />
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 text-label-s text-white drop-shadow">
                    <Play className="size-3 fill-current" /> {compactNumber(r.viewCount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : tab === "hashtags" ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {results.hashtags.map((h) => (
              <li key={h.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(h.tag)}`}
                  className="flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3.5 hover:bg-hover"
                >
                  <span className="flex size-11 items-center justify-center rounded-md bg-brand-soft text-brand-text">
                    <Hash className="size-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-title-s">#{h.tag}</span>
                    <span className="block text-caption text-faint">{compactNumber(h.postCount)} posts</span>
                  </span>
                  {h.trending && (
                    <span className="rounded-full bg-sun-soft px-2 py-0.5 text-label-s text-warning">Trending</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {results.places.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/place/${p.id}`}
                  className="group block overflow-hidden rounded-[20px] border border-line bg-surface"
                >
                  <span className="relative block aspect-[16/10]">
                    <Image
                      src={p.coverUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 280px, 50vw"
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                  </span>
                  <span className="block p-3.5">
                    <span className="flex items-center gap-2 text-title-s">
                      {p.nameEn}
                      <span lang="km" className="font-khmer text-km-small text-muted-foreground">
                        {p.nameKm}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-caption text-faint">
                      <MapPin className="size-3" /> {p.province} · {compactNumber(p.postCount)} posts
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
