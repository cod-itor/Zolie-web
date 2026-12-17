"use client"

/** Events, event-driven: an event_reminder push refreshes that one event, and only if it’s already cached. */
import { unstable_serialize, useSWRConfig } from "swr"

import { useRealtime } from "@/lib/realtime/realtime"

import { eventKey } from "./event-utils"

export function useEventsLive() {
  const { cache, mutate } = useSWRConfig()
  useRealtime("notifications", ({ notification }) => {
    if (notification.type !== "event_reminder" || notification.targetType !== "event" || !notification.targetId) return
    const key = eventKey(notification.targetId)
    if (cache.get(unstable_serialize(key))?.data) void mutate(key)
  })
}
