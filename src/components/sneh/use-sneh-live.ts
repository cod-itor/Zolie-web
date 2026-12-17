"use client"

/**
 * Sneh, event-driven: the likes-you count polls every 60 s while visible (SWR pauses when the tab is
 * hidden or nothing using it is mounted), and pushed notifications refresh only the affected caches:
 *   match        → likes count + matches + likes received
 *   dating_intro → likes count + intros received + likes received
 */
import { useSWRConfig } from "swr"

import { api } from "@/lib/api"
import { useApi, useInvalidate } from "@/lib/api/hooks"
import { useRealtime } from "@/lib/realtime/realtime"

import { snehKeys } from "./sneh-data"

export function useLikesCount(enabled: boolean) {
  return useApi(enabled ? snehKeys.likesCount : null, () => api.dating.receivedLikesCount(), {
    refreshInterval: 60_000,
  })
}

export function useSnehLive() {
  const { mutate } = useSWRConfig()
  const invalidate = useInvalidate()
  useRealtime("notifications", ({ notification }) => {
    if (notification.type === "match") {
      void mutate(snehKeys.likesCount)
      void invalidate(snehKeys.matches[0], snehKeys.likes[0])
    } else if (notification.type === "dating_intro") {
      void mutate(snehKeys.likesCount)
      void invalidate(snehKeys.intros[0], snehKeys.likes[0])
    }
  })
}
