"use client"

/**
 * Live updates over STOMP (wss://…/ws). One connection per signed-in tab.
 *
 *   useRealtime("messages", (m) => …)          // MessageResponse
 *   const { publish, state } = useRealtimeClient()
 *   publish(`/app/conversations/${id}/typing`, { typing: true })
 *   publish(`/app/conversations/${id}/read`, { lastReadMessageId })
 *
 * - The STOMP library is loaded with a dynamic import only once someone is signed in.
 * - Every (re)connect sends a fresh Firebase ID token in the CONNECT headers.
 * - Reconnects with backoff (1s → 30s); heartbeats 20s like the server.
 * - Demo mode never connects; handlers simply never fire (mock screens update locally).
 *
 * Handlers should write into the SWR cache (mutate) instead of refetching everything.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import type { Client, IMessage, StompSubscription } from "@stomp/stompjs"

import type {
  ApiErrorBody,
  ConversationEventResponse,
  FeedEvent,
  MediaEvent,
  MessageAckResponse,
  MessageReactionEventResponse,
  MessageResponse,
  NotificationPushResponse,
  PostsEvent,
  PresenceEvent,
  ReadReceiptResponse,
  StoriesEvent,
  TypingResponse,
} from "@/types/api"
import { USE_MOCKS, WS_URL } from "@/lib/api/config"
import { authClient } from "@/lib/auth/auth-client"
import { useSession } from "@/lib/auth/session"

export interface RealtimeEvents {
  messages: MessageResponse
  receipts: ReadReceiptResponse
  reactions: MessageReactionEventResponse
  typing: TypingResponse
  conversations: ConversationEventResponse
  notifications: NotificationPushResponse
  acks: MessageAckResponse
  errors: ApiErrorBody
  // Event-driven backend (see LIVE_QUEUES): feed, stories, watched posts/reels, media processing, presence
  feed: FeedEvent
  stories: StoriesEvent
  posts: PostsEvent
  media: MediaEvent
  presence: PresenceEvent
  /** Synthetic: emitted after a reconnect so screens can resync what they may have missed */
  reconnected: { at: number }
}
export type RealtimeEvent = keyof RealtimeEvents
export type ConnectionState = "off" | "connecting" | "connected" | "reconnecting"

const QUEUES: RealtimeEvent[] = [
  "messages",
  "receipts",
  "reactions",
  "typing",
  "conversations",
  "notifications",
  "acks",
  "errors",
]

/**
 * Queues of the event-driven backend. NEXT_PUBLIC_LIVE_EVENTS: "on" | "off" | "auto" (default).
 * "auto" subscribes to them and, if the server refuses (older backend → STOMP ERROR right after
 * subscribing), reconnects with the core queues only for the rest of the tab session.
 */
const LIVE_QUEUES: RealtimeEvent[] = ["feed", "stories", "posts", "media", "presence"]
const LIVE_MODE = (process.env.NEXT_PUBLIC_LIVE_EVENTS ?? "auto") as "on" | "off" | "auto"
const LIVE_OFF_KEY = "zolie-live-events-off"
const liveAllowed = () => {
  if (LIVE_MODE === "off") return false
  if (LIVE_MODE === "on") return true
  try {
    return sessionStorage.getItem(LIVE_OFF_KEY) !== "1"
  } catch {
    return true
  }
}

/* ── Watch registry: posts/reels currently on screen → SEND /app/watch {posts, reels} (max 50) ── */
const watched = { post: new Map<string, number>(), reel: new Map<string, number>() }
let watchTimer: ReturnType<typeof setTimeout> | null = null
let watchPublish: (() => void) | null = null
function scheduleWatch() {
  if (watchTimer) clearTimeout(watchTimer)
  watchTimer = setTimeout(() => watchPublish?.(), 400)
}
const watchPayload = () => {
  const newest = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
  const posts = newest(watched.post)
  const reels = newest(watched.reel)
  // max 50 in total, most recently shown first
  const p = posts.slice(0, 50)
  const r = reels.slice(0, Math.max(0, 50 - p.length))
  return { posts: p, reels: r }
}

type Listener = (payload: never) => void

class RealtimeHub {
  private listeners = new Map<RealtimeEvent, Set<Listener>>()
  on<E extends RealtimeEvent>(event: E, cb: (p: RealtimeEvents[E]) => void) {
    let set = this.listeners.get(event)
    if (!set) this.listeners.set(event, (set = new Set()))
    set.add(cb as Listener)
    return () => void set!.delete(cb as Listener)
  }
  emit<E extends RealtimeEvent>(event: E, payload: RealtimeEvents[E]) {
    this.listeners.get(event)?.forEach((l) => (l as (p: RealtimeEvents[E]) => void)(payload))
  }
}

interface RealtimeContextValue {
  hub: RealtimeHub
  state: ConnectionState
  /** true while connected AND subscribed to the event-driven queues (feed, stories, posts, media) —
   *  screens may drop their polling then */
  live: boolean
  /** Send to an /app/... destination. Returns false when not connected (caller may fall back to REST). */
  publish: (destination: string, body: unknown) => boolean
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { status, account } = useSession()
  const hub = useMemo(() => new RealtimeHub(), [])
  const [state, setState] = useState<ConnectionState>("off")
  const [live, setLive] = useState(false)
  const clientRef = useRef<Client | null>(null)
  const uid = status === "ready" ? account?.uid : undefined

  useEffect(() => {
    if (!uid || USE_MOCKS || !WS_URL) return
    let cancelled = false
    let client: Client | null = null
    let attempts = 0
    let everConnected = false
    let liveSubscribedAt = 0
    const subs: StompSubscription[] = []

    void import("@stomp/stompjs").then(({ Client }) => {
      if (cancelled) return
      client = new Client({
        brokerURL: WS_URL,
        heartbeatIncoming: 20_000,
        heartbeatOutgoing: 20_000,
        reconnectDelay: 1_000,
        // Fresh token on every (re)connect
        beforeConnect: async (c) => {
          setState(attempts === 0 ? "connecting" : "reconnecting")
          attempts++
          c.reconnectDelay = Math.min(30_000, 1_000 * 2 ** Math.min(attempts, 5))
          const token = await authClient()
            .getIdToken(attempts > 1)
            .catch(() => null)
          if (!token) {
            void c.deactivate()
            setState("off")
            return
          }
          c.connectHeaders = { Authorization: `Bearer ${token}` }
        },
        onConnect: () => {
          attempts = 1
          setState("connected")
          subs.length = 0
          const withLive = liveAllowed()
          for (const q of withLive ? [...QUEUES, ...LIVE_QUEUES] : QUEUES) {
            subs.push(
              client!.subscribe(`/user/queue/${q}`, (msg: IMessage) => {
                try {
                  hub.emit(q, JSON.parse(msg.body))
                } catch {}
              }),
            )
          }
          liveSubscribedAt = withLive ? Date.now() : 0
          setLive(withLive)
          // Tell the server which posts/clips are on screen again (the set is per connection)
          watchPublish?.()
          if (everConnected) hub.emit("reconnected", { at: Date.now() })
          everConnected = true
        },
        onWebSocketClose: () => {
          if (!cancelled) setState("reconnecting")
        },
        onStompError: () => {
          if (cancelled) return
          // An older backend refuses the new queues right after we subscribe: fall back to the core ones
          if (LIVE_MODE === "auto" && liveSubscribedAt && Date.now() - liveSubscribedAt < 5_000) {
            try {
              sessionStorage.setItem(LIVE_OFF_KEY, "1")
            } catch {}
            setLive(false)
          }
          setState("reconnecting")
        },
      })
      clientRef.current = client
      watchPublish = () => {
        if (!client?.connected || !liveAllowed()) return
        client.publish({
          destination: "/app/watch",
          body: JSON.stringify(watchPayload()),
          headers: { "content-type": "application/json" },
        })
      }
      client.activate()
    })

    return () => {
      cancelled = true
      subs.forEach((s) => {
        try {
          s.unsubscribe()
        } catch {}
      })
      void client?.deactivate()
      clientRef.current = null
      watchPublish = null
      setState("off")
      setLive(false)
    }
  }, [uid, hub])

  const value = useMemo<RealtimeContextValue>(
    () => ({
      hub,
      state,
      live: live && state === "connected",
      publish: (destination, body) => {
        const c = clientRef.current
        if (!c?.connected) return false
        c.publish({ destination, body: JSON.stringify(body), headers: { "content-type": "application/json" } })
        return true
      },
    }),
    [hub, state, live],
  )

  return <RealtimeContext value={value}>{children}</RealtimeContext>
}

export function useRealtimeClient() {
  const ctx = useContext(RealtimeContext)
  if (!ctx) throw new Error("useRealtimeClient must be used inside <RealtimeProvider>")
  return ctx
}

/** Subscribe to one live event type for the lifetime of the component. */
export function useRealtime<E extends RealtimeEvent>(event: E, handler: (payload: RealtimeEvents[E]) => void) {
  const ctx = useContext(RealtimeContext)
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    if (!ctx) return
    return ctx.hub.on(event, (p) => ref.current(p))
  }, [ctx, event])
}

/**
 * Keep a post or clip in the server's watch set while it is on screen (or open):
 *   useWatch("post", post.id, isVisible)
 * Live `posts` events (stats, new comments, poll results) then arrive for it on /user/queue/posts.
 */
export function useWatch(kind: "post" | "reel", id: string | null | undefined, active = true) {
  useEffect(() => {
    if (!id || !active) return
    watched[kind].set(id, Date.now())
    scheduleWatch()
    return () => {
      watched[kind].delete(id)
      scheduleWatch()
    }
  }, [kind, id, active])
}

/** true when the live event queues are active (drop polling then) */
export function useLiveEvents() {
  return useContext(RealtimeContext)?.live ?? false
}
