"use client"

import { useSyncExternalStore } from "react"

/** navigator.onLine, kept in sync with the online/offline events. */
export function useOnline() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("online", onChange)
      window.addEventListener("offline", onChange)
      return () => {
        window.removeEventListener("online", onChange)
        window.removeEventListener("offline", onChange)
      }
    },
    () => navigator.onLine,
    () => true,
  )
}
