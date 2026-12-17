"use client"

/**
 * Unread counts for the navigation.
 * - Notifications: GET /notifications/unread-count (keys.unreadNotifications); the STOMP push
 *   (/user/queue/notifications) carries the new count and the notifications screen writes it into this key.
 * - Messages: number of chats with unread messages, GET /conversations/unread-count (falls back to the
 *   first page of ?folder=unread on servers without it). Live changes are patched into this key by the
 *   chat layer (components/messages/chat-live.tsx bumps it ±1 when a conversation's unread state flips).
 * Both keys are fetched once and then only refreshed every 2 minutes / on focus — never on every
 * route change (three nav components mount this hook on each page).
 */
import { useSWRConfig } from "swr"

import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useSession } from "@/lib/auth/session"
import { useRealtime } from "@/lib/realtime/realtime"
import type { UnreadCountResponse } from "@/types/api"

const UNREAD_CHATS = ["conversations-unread-count"] as const

const BADGE = {
  refreshInterval: 120_000,
  revalidateIfStale: false,
  dedupingInterval: 30_000,
  focusThrottleInterval: 60_000,
} as const

export function useNavBadges() {
  const { status } = useSession()
  const { mutate } = useSWRConfig()
  const on = status === "ready"
  const notifications = useApi(on ? keys.unreadNotifications : null, () => api.notifications.unreadCount(), BADGE)
  // Shape {count, more} is shared with chat-live's local ±1 patches
  const chats = useApi(
    on ? UNREAD_CHATS : null,
    () =>
      api.conversations
        .unreadCount()
        .then((r) => ({ count: r.count, more: false }))
        .catch(() =>
          api.conversations
            .list("unread", { limit: 50 })
            .then((p) => ({ count: p.items.length, more: !!p.nextCursor })),
        ),
    BADGE,
  )

  useRealtime("notifications", ({ unreadCount }) => {
    void mutate<UnreadCountResponse>(keys.unreadNotifications, { unreadCount }, { revalidate: false })
  })

  return {
    notifications: notifications.data?.unreadCount ?? 0,
    messages: chats.data ? chats.data.count + (chats.data.more ? 1 : 0) : 0,
  }
}
