"use client"

/**
 * Post views (reach): a post counts as seen once at least half of it has been on screen for 1 second.
 * Seen ids are batched and sent with POST /posts/views every ~10 s, when the tab is hidden and on
 * pagehide, at most 200 per request. Each id is sent once per page session.
 *
 *   const { ref, visible } = usePostView(post.id, { track: !guest })   // on the card's root element
 */
import { useEffect, useRef, useState } from "react"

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
const entryOf = new WeakMap<Element, { id: string; track: boolean; onVisible: (v: boolean) => void }>()

/** At least half the card is on screen (or half the viewport, for cards taller than the screen). */
const halfVisible = (e: IntersectionObserverEntry) =>
  e.isIntersecting &&
  (e.intersectionRatio >= 0.5 || (!!e.rootBounds && e.intersectionRect.height >= e.rootBounds.height * 0.5))

function ensure() {
  if (observer || typeof window === "undefined") return
  queue = createViewQueue((ids, keepalive) => api.posts.recordViews(ids, { keepalive }))
  setInterval(() => queue?.flush(), FLUSH_MS)
  const flush = () => queue?.flush(true)
  window.addEventListener("pagehide", flush)
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush())
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const entry = entryOf.get(e.target)
        if (!entry) continue
        const visible = halfVisible(e)
        entry.onVisible(visible)
        if (!entry.track) continue
        if (visible) {
          if (!timers.has(e.target))
            timers.set(
              e.target,
              setTimeout(() => {
                timers.delete(e.target)
                queue?.add(entry.id)
              }, DWELL_MS),
            )
        } else {
          clearTimeout(timers.get(e.target))
          timers.delete(e.target)
        }
      }
    },
    { threshold: [0, 0.25, 0.5, 0.75] },
  )
}

/**
 * One shared IntersectionObserver for every post card: `visible` (≥ 50 % on screen, used to watch the post
 * for live stats) and, when `track` is on, view counting. `observe = false` (static showcases) does nothing.
 */
export function usePostView<E extends Element = HTMLElement>(postId: string, { observe = true, track = true } = {}) {
  const ref = useRef<E>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !observe) return
    ensure()
    entryOf.set(el, { id: postId, track, onVisible: setVisible })
    observer?.observe(el)
    return () => {
      observer?.unobserve(el)
      entryOf.delete(el)
      clearTimeout(timers.get(el))
      timers.delete(el)
    }
  }, [postId, observe, track])
  return { ref, visible: observe && visible }
}
