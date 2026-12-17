"use client"

import { useEffect, useState } from "react"

import { api, isApiError } from "@/lib/api"

import { WatchBuffer } from "./clip-utils"

const FLUSH_EVERY_MS = 15_000

/**
 * Watch-time tracking for Clips. Players call `buffer.add(reelId, ms)` while a clip plays;
 * views are sent in batches (≤ 50) to POST /reels/views every 15 s, when the tab is hidden,
 * on pagehide and when the feed unmounts. Disabled for guests (the endpoint needs an account).
 */
export function useReelViews(enabled: boolean): WatchBuffer {
  const [buffer] = useState(() => new WatchBuffer())

  useEffect(() => {
    if (!enabled) return
    // keepalive lets the request finish while the page is being hidden or unloaded
    const flush = (keepalive = false) => {
      // Drain everything that is ready, 50 per call (≈ 3 KB, far under the 64 KB keepalive limit)
      for (let batch = buffer.drain(); batch.length > 0; batch = buffer.drain()) {
        const sent = batch
        api.reels.recordViews(sent, keepalive ? { keepalive: true } : undefined).catch((e: unknown) => {
          // Retry later only for transient failures (offline, 5xx, rate limit)
          if (!isApiError(e) || e.status === 0 || e.status === 429 || e.status >= 500) buffer.restore(sent)
        })
      }
    }
    const onVisibility = () => document.visibilityState === "hidden" && flush(true)
    const onPageHide = () => flush(true)
    const timer = setInterval(() => flush(), FLUSH_EVERY_MS)
    window.addEventListener("pagehide", onPageHide)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      clearInterval(timer)
      window.removeEventListener("pagehide", onPageHide)
      document.removeEventListener("visibilitychange", onVisibility)
      flush()
    }
  }, [enabled, buffer])

  return buffer
}
