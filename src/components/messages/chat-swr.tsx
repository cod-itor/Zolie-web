"use client"

/**
 * Messages are event-driven: once a chat or list is cached, STOMP events (ChatLive) keep it current
 * and a reconnect resyncs it, so opening a chat or focusing the window doesn't refetch it.
 * (First loads still fetch; presigned media that expired refetch through onExpired.)
 */
import { SWRConfig } from "swr"

const EVENT_DRIVEN = { revalidateIfStale: false, revalidateOnFocus: false } as const

export function ChatSWR({ children }: { children: React.ReactNode }) {
  return <SWRConfig value={EVENT_DRIVEN}>{children}</SWRConfig>
}
