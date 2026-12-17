"use client"

import { useSyncExternalStore } from "react"

/**
 * `true` when the media query matches. Server render (and the first client
 * render) use `serverDefault`, so the markup always hydrates cleanly.
 */
export function useMediaQuery(query: string, serverDefault = false) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => serverDefault,
  )
}
