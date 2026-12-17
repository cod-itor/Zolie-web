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
  MessageAckResponse,
  MessageReactionEventResponse,
  MessageResponse,
  NotificationPushResponse,
  ReadReceiptResponse,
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
  /** Send to an /app/... destination. Returns false when not connected (caller may fall back to REST). */
  publish: (destination: string, body: unknown) => boolean
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { status, account } = useSession()
  const hub = useMemo(() => new RealtimeHub(), [])
  const [state, setState] = useState<ConnectionState>("off")
  const clientRef = useRef<Client | null>(null)
  const uid = status === "ready" ? account?.uid : undefined

  useEffect(() => {
    if (!uid || USE_MOCKS || !WS_URL) return
    let cancelled = false
    let client: Client | null = null
    let attempts = 0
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
          for (const q of QUEUES) {
            subs.push(
              client!.subscribe(`/user/queue/${q}`, (msg: IMessage) => {
                try {
                  hub.emit(q, JSON.parse(msg.body))
                } catch {}
              }),
            )
          }
        },
        onWebSocketClose: () => {
          if (!cancelled) setState("reconnecting")
        },
        onStompError: () => {
          if (!cancelled) setState("reconnecting")
        },
      })
      clientRef.current = client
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
      setState("off")
    }
  }, [uid, hub])

  const value = useMemo<RealtimeContextValue>(
    () => ({
      hub,
      state,
      publish: (destination, body) => {
        const c = clientRef.current
        if (!c?.connected) return false
        c.publish({ destination, body: JSON.stringify(body), headers: { "content-type": "application/json" } })
        return true
      },
    }),
    [hub, state],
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
