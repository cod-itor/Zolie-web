"use client"

/**
 * Post views (reach): a post counts as seen once at least half of it has been on screen for 1 second.
 * Seen ids are batched and sent with POST /posts/views every ~10 s, when the tab is hidden and on
 * pagehide, at most 200 per request. Each id is sent once per page session.
 *
 *   const ref = usePostView(post.id)   // on the card's root element
 */
import { useEffect, useRef } from "react"

import { api } from "@/lib/api"

const DWELL_MS = 1_000
const FLUSH_MS = 10_000
export const MAX_BATCH = 200

/** Batching queue, kept separate from the DOM so it can be tested. */
export function createViewQueue(send: (ids: string[], keepalive: boolean) => Promise<unknown>) {
  const sent = new Set<string>()
  let pending: string[] = []
  return {
    add(id: string) {
      if (sent.has(id) || pending.includes(id)) return
      pending.push(id)
    },
    /** Sends up to MAX_BATCH ids (failed ids go back for the next flush); `keepalive` lets it outlive the page. */
    flush(keepalive = false) {
      if (pending.length === 0) return
      const batch = pending.slice(0, MAX_BATCH)
      pending = pending.slice(MAX_BATCH)
      batch.forEach((id) => sent.add(id))
      void send(batch, keepalive).catch(() => {
        batch.forEach((id) => sent.delete(id))
        pending = [...batch, ...pending]
      })
    },
    get size() {
      return pending.length
    },
  }
}

let queue: ReturnType<typeof createViewQueue> | null = null
let observer: IntersectionObserver | null = null
const timers = new Map<Element, ReturnType<typeof setTimeout>>()
const idOf = new WeakMap<Element, string>()

function ensure() {
  if (queue || typeof window === "undefined") return
  queue = createViewQueue((ids, keepalive) => api.posts.recordViews(ids, { keepalive }))
  setInterval(() => queue?.flush(), FLUSH_MS)
  const flush = () => queue?.flush(true)
  window.addEventListener("pagehide", flush)
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush())
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = idOf.get(e.target)
        if (!id) continue
        if (e.isIntersecting && e.intersectionRatio >= 0.5) {
          if (!timers.has(e.target))
            timers.set(
              e.target,
              setTimeout(() => {
                timers.delete(e.target)
                queue?.add(id)
              }, DWELL_MS),
            )
        } else {
          clearTimeout(timers.get(e.target))
          timers.delete(e.target)
        }
      }
    },
    { threshold: [0, 0.5] },
  )
}

/** Attach to a post's root element. Skip for guests (the endpoint needs an account). */
export function usePostView<E extends Element = HTMLElement>(postId: string, enabled = true) {
  const ref = useRef<E>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    ensure()
    idOf.set(el, postId)
    observer?.observe(el)
    return () => {
      observer?.unobserve(el)
      clearTimeout(timers.get(el))
      timers.delete(el)
    }
  }, [postId, enabled])
  return ref
}
