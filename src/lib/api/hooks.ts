"use client"

/**
 * Client-side data fetching (SWR). The Firebase token lives in the browser, so every
 * screen that needs it fetches here, after hydration. Public data works the same way
 * for guests (no token is sent).
 *
 *   const { data, error, isLoading, mutate } = useApi(["post", id], () => api.posts.get(id))
 *   const list = useCursorList(["feed-home"], (cursor) => api.feed.home({ cursor }))
 *
 * Keys are arrays; the first element names the resource. `null` key = don't fetch yet.
 * Signing in or out clears the whole cache (see AuthProvider), so per-viewer fields
 * (likedByMe, followStatus, …) never leak between accounts.
 */
import { useCallback, useEffect, useMemo, useRef } from "react"
import useSWR, { preload, useSWRConfig, type SWRConfiguration } from "swr"
import useSWRInfinite from "swr/infinite"

import type { CursorPage } from "@/types/api"

import { isApiError } from "./errors"

export type Key = readonly unknown[] | null | false | undefined

const NO_RETRY_STATUSES = new Set([400, 401, 403, 404, 409, 413, 415, 422])

/**
 * Shared defaults (set once in <Providers>):
 * cache per key, dedupe identical requests, revalidate on focus/reconnect (this also renews
 * presigned media URLs), keep previous data while revalidating, retry transient errors with
 * SWR's exponential backoff, never retry client errors.
 */
export const swrDefaults: SWRConfiguration = {
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  focusThrottleInterval: 30_000,
  dedupingInterval: 4_000,
  keepPreviousData: true,
  shouldRetryOnError: (err) => !(isApiError(err) && NO_RETRY_STATUSES.has(err.status)),
  errorRetryCount: 3,
  errorRetryInterval: 2_000,
}

export function useApi<T>(key: Key, fetcher: () => Promise<T>, config?: SWRConfiguration<T>) {
  return useSWR<T>(key || null, fetcher, config)
}

/**
 * Warm the cache before navigation (hover / focus / visible), e.g.
 *   onMouseEnter={() => prefetch(["post", id], () => api.posts.get(id))}
 * Use the exact same key + fetcher as the page that will read it.
 */
export function prefetch<T>(key: readonly unknown[], fetcher: () => Promise<T>) {
  void preload(key, fetcher).catch(() => {})
}

/**
 * Infinite-scroll trigger: attach the returned ref to an element near the end of a list.
 * Calls `loadMore` when it comes within `rootMargin` of the viewport, so the next page is
 * already loading before the person reaches the end.
 */
export function useLoadMoreRef<E extends Element = HTMLDivElement>(
  list: Pick<CursorList<unknown>, "hasMore" | "isLoadingMore" | "loadMore">,
  rootMargin = "1200px 0px",
) {
  const ref = useRef<E>(null)
  const latest = useRef(list)
  useEffect(() => {
    latest.current = list
  })
  useEffect(() => {
    const el = ref.current
    if (!el || !list.hasMore) return
    const io = new IntersectionObserver(
      (entries) => {
        const l = latest.current
        if (entries.some((e) => e.isIntersecting) && l.hasMore && !l.isLoadingMore) l.loadMore()
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [list.hasMore, list.isLoadingMore, rootMargin])
  return ref
}

/**
 * Mounted infinite lists by resource name. SWR's filter-mutate skips infinite ("$inf$") keys,
 * so useInvalidate() refreshes those lists through this registry instead.
 */
const listRefreshers = new Map<string, Set<() => void>>()

export interface CursorList<T> {
  items: T[]
  error: unknown
  isLoading: boolean
  isLoadingMore: boolean
  isValidating: boolean
  hasMore: boolean
  loadMore: () => void
  /** Re-fetch all loaded pages */
  refresh: () => Promise<unknown>
  /** Optimistic local edit of the loaded items (no refetch) */
  update: (fn: (items: T[]) => T[]) => void
}

/**
 * Infinite list over a `{items, nextCursor}` endpoint.
 * `fetchPage(cursor)` gets `null` for the first page.
 */
export function useCursorList<T>(
  key: Key,
  fetchPage: (cursor: string | null) => Promise<CursorPage<T>>,
  config?: { revalidateFirstPage?: boolean; refreshInterval?: number },
): CursorList<T> {
  const keyId = key ? JSON.stringify(key) : null
  const getKey = useCallback(
    (index: number, prev: CursorPage<T> | null) => {
      if (!keyId) return null
      const base = JSON.parse(keyId) as unknown[]
      if (index === 0) return [...base, "page", null] as const
      if (!prev?.nextCursor) return null
      return [...base, "page", prev.nextCursor] as const
    },
    [keyId],
  )
  const res = useSWRInfinite<CursorPage<T>>(
    getKey,
    (k: readonly unknown[]) => fetchPage(k[k.length - 1] as string | null),
    {
      revalidateFirstPage: config?.revalidateFirstPage ?? false,
      refreshInterval: config?.refreshInterval,
    },
  )
  const { data, error, size, setSize, isValidating, isLoading, mutate } = res

  useEffect(() => {
    if (!keyId) return
    const name = String((JSON.parse(keyId) as unknown[])[0])
    const refresh = () => void mutate()
    let set = listRefreshers.get(name)
    if (!set) listRefreshers.set(name, (set = new Set()))
    set.add(refresh)
    return () => void set.delete(refresh)
  }, [keyId, mutate])
  const items = useMemo(() => (data ?? []).flatMap((p) => p?.items ?? []), [data])
  const last = data?.[data.length - 1]
  const hasMore = !!last?.nextCursor
  const isLoadingMore = isLoading || (size > 0 && !!data && typeof data[size - 1] === "undefined")

  return {
    items,
    error,
    isLoading,
    isLoadingMore,
    isValidating,
    hasMore,
    loadMore: () => {
      if (hasMore && !isLoadingMore) void setSize(size + 1)
    },
    refresh: () => mutate(),
    update: (fn) => {
      void mutate(
        (pages) => {
          if (!pages) return pages
          // Apply the edit to the flattened list, then cut it back into the same page sizes
          const flat = fn(pages.flatMap((p) => p.items))
          let offset = 0
          return pages.map((p, i) => {
            const n = i === pages.length - 1 ? flat.length - offset : p.items.length
            const slice = flat.slice(offset, offset + n)
            offset += n
            return { ...p, items: slice }
          })
        },
        { revalidate: false },
      )
    },
  }
}

/**
 * Revalidate every cached key whose first element is one of `names` (e.g. after a mutation):
 * plain useApi keys through SWR's filter-mutate, mounted cursor lists through the registry above.
 */
export function useInvalidate() {
  const { mutate } = useSWRConfig()
  return useCallback(
    (...names: string[]) => {
      names.forEach((n) => listRefreshers.get(n)?.forEach((refresh) => refresh()))
      return mutate((key) => Array.isArray(key) && names.includes(String(key[0])))
    },
    [mutate],
  )
}
