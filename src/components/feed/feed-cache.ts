"use client"

/**
 * Writes into cursor-list caches (useSWRInfinite) from outside the list, e.g. putting a new post at
 * the top of the home feed after it was created. SWR's filter-mutate skips infinite keys, so this
 * addresses them by their serialized key (`useCursorList` asks for `[...base, "page", null]` first).
 */
import { useCallback, useEffect, useState } from "react"
import { useSWRConfig } from "swr"
import { unstable_serialize } from "swr/infinite"

import { keys } from "@/lib/api/keys"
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
  return useCallback(
    (post: PostResponse) => {
      const add = (pages?: CursorPage<PostResponse>[]) => prependToPages(pages, post)
      void mutate(listKey(keys.feedHome), add, { revalidate: false })
      void mutate(listKey(keys.userPosts(post.author.id)), add, { revalidate: false })
      void mutate(keys.post(post.id), post, { revalidate: false })
    },
    [mutate],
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
