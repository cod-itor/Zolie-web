"use client"

/**
 * Writes into cursor-list caches (useSWRInfinite) from outside the list, e.g. putting a new post at
 * the top of the home feed after it was created. SWR's filter-mutate skips infinite keys, so this
 * addresses them by their serialized key (`useCursorList` asks for `[...base, "page", null]` first).
 */
import { useCallback, useEffect, useMemo, useState } from "react"
import { useSWRConfig } from "swr"
import { unstable_serialize } from "swr/infinite"

import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useSession } from "@/lib/auth/session"
import type { CursorPage, PostResponse } from "@/types/api"

import { prependUnique } from "./post-utils"

export const listKey = (base: readonly unknown[]) => unstable_serialize(() => [...base, "page", null])

/** Pure: put `item` first in the first page (no duplicates). */
export function prependToPages<T extends { id: string }>(pages: CursorPage<T>[] | undefined, item: T) {
  if (!pages || pages.length === 0) return pages
  return [{ ...pages[0], items: prependUnique(pages[0].items, item) }, ...pages.slice(1)]
}

/** Returns a function that adds a just-created post to the home feed and the author's profile grid. */
export function useInsertNewPost() {
  const { mutate } = useSWRConfig()
  const { refreshMe } = useSession()
  return useCallback(
    (post: PostResponse) => {
      const add = (pages?: CursorPage<PostResponse>[]) => prependToPages(pages, post)
      void mutate(listKey(keys.feedHome), add, { revalidate: false })
      // With feed tabs: your own post shows at the top of both
      void mutate(listKey([...keys.feedHome, "for_you"]), add, { revalidate: false })
      void mutate(listKey([...keys.feedHome, "following"]), add, { revalidate: false })
      // postCount moves on (the Welcome card's "Share your first post")
      void refreshMe()
      void mutate(listKey(keys.userPosts(post.author.id)), add, { revalidate: false })
      void mutate(keys.post(post.id), post, { revalidate: false })
    },
    [mutate, refreshMe],
  )
}

/** Debounced copy of a value (search boxes). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

const isPost = (x: unknown): x is PostResponse =>
  !!x && typeof x === "object" && "id" in x && "media" in x && "likeCount" in x && "author" in x

/** Pure: apply `fn` to the post with `id` in cursor pages; returns the same pages object when nothing matched. */
export function patchPages<T>(
  pages: CursorPage<T>[] | undefined,
  id: string,
  fn: (p: PostResponse) => PostResponse | null,
): CursorPage<T>[] | undefined {
  if (!Array.isArray(pages)) return pages
  let changed = false
  const next = pages.map((page) => {
    if (!page || !Array.isArray(page.items) || !page.items.some((x) => isPost(x) && x.id === id)) return page
    changed = true
    const items: T[] = []
    for (const x of page.items) {
      if (isPost(x) && x.id === id) {
        const p = fn(x)
        if (p) items.push(p as T)
      } else items.push(x)
    }
    return { ...page, items }
  })
  return changed ? next : pages
}

/**
 * Patch or remove one post in every cached post list (feeds, profile grids, hashtag/search results)
 * and in keys.post(id) — cache writes only, no refetch. Used for live events (stats, post_removed).
 */
export function usePostCache() {
  const { cache, mutate } = useSWRConfig()
  return useMemo(() => {
    function each(id: string, fn: (p: PostResponse) => PostResponse | null) {
      for (const key of cache.keys()) {
        if (typeof key !== "string" || !key.startsWith("$inf$")) continue
        const pages = cache.get(key)?.data as CursorPage<unknown>[] | undefined
        if (patchPages(pages, id, fn) === pages) continue
        void mutate(key, (current?: CursorPage<unknown>[]) => patchPages(current, id, fn), { revalidate: false })
      }
      void mutate(keys.post(id), (current?: PostResponse) => (current ? (fn(current) ?? undefined) : current), {
        revalidate: false,
      })
    }
    return {
      patch: (id: string, fn: (p: PostResponse) => PostResponse) => each(id, fn),
      remove: (id: string) => each(id, () => null),
    }
  }, [cache, mutate])
}

/**
 * Is the discovery release deployed (feed tabs, /explore, suggestions)? A 200 from GET /explore/interests
 * means yes; any error (404 on older servers) means no. Fetched once per session and shared.
 */
export function useDiscovery() {
  const res = useApi(["explore-interests"], () => api.explore.interests(), {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
    revalidateIfStale: false,
    dedupingInterval: 600_000,
  })
  return { available: !!res.data && !res.error, interests: res.data ?? [], checking: res.isLoading }
}
