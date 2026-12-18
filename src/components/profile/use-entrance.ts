"use client"

import { useState } from "react"

import { useFirstLoad } from "@/components/shared/data-states"

/**
 * First-load stagger only when the data really arrives after mount. A remount on cached data (tab switch,
 * back navigation) renders still: no replayed cascade, and no 700 ms timer re-rendering the list mid-transition.
 */
export function useEntrance(ready: boolean, hasDataNow: boolean): boolean {
  const [cachedAtMount] = useState(hasDataNow)
  const first = useFirstLoad(!cachedAtMount && ready)
  return !cachedAtMount && first
}
