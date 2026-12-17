"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

/** false during the server render and hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
