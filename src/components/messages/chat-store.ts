"use client"

/**
 * Tiny in-memory stores for chat state that is NOT server data and so does not belong in SWR:
 *   • pending (optimistic) messages: "sending" → confirmed / "failed" + retry
 *   • who is typing in which conversation (expires on its own)
 *   • read receipts seen this session (the API has no endpoint for the other person's lastReadAt)
 *   • which threads are open and visible (so live messages don't bump their unread count)
 */
import { useSyncExternalStore } from "react"

import type { ReplyPreviewResponse } from "@/types/api"

type Listener = () => void

export class Store<T> {
  private value: T
  private listeners = new Set<Listener>()
  constructor(initial: T) {
    this.value = initial
  }
  get = () => this.value
  set = (next: T | ((prev: T) => T)) => {
    const v = typeof next === "function" ? (next as (p: T) => T)(this.value) : next
    if (v === this.value) return
    this.value = v
    this.listeners.forEach((l) => l())
  }
  subscribe = (l: Listener) => {
    this.listeners.add(l)
    return () => void this.listeners.delete(l)
  }
}

export function useStore<T, S>(store: Store<T>, select: (v: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.get()),
  )
}

// ── Pending (optimistic) messages ──────────────────────────────────

export interface PendingMessage {
  clientMessageId: string
  conversationId: string
  type: "text" | "image" | "voice"
  text?: string
  /** Local object URL so the photo / voice note shows before the upload finishes */
  previewUrl?: string
  durationMs?: number
  file?: File
  mediaId?: string
  /** Replying to a message (b909494): sent as replyToMessageId, shown as a quote meanwhile */
  replyTo?: ReplyPreviewResponse
  status: "sending" | "failed"
  progress?: number
  createdAt: string
}

const EMPTY: PendingMessage[] = []
export const pendingStore = new Store<Record<string, PendingMessage[]>>({})

export const pending = {
  add(p: PendingMessage) {
    pendingStore.set((s) => ({ ...s, [p.conversationId]: [...(s[p.conversationId] ?? []), p] }))
  },
  update(clientMessageId: string, patch: Partial<PendingMessage>) {
    pendingStore.set((s) => {
      for (const [cid, list] of Object.entries(s)) {
        const i = list.findIndex((p) => p.clientMessageId === clientMessageId)
        if (i >= 0) {
          const next = list.slice()
          next[i] = { ...next[i], ...patch }
          return { ...s, [cid]: next }
        }
      }
      return s
    })
  },
  remove(clientMessageId: string) {
    pendingStore.set((s) => {
      for (const [cid, list] of Object.entries(s)) {
        const p = list.find((x) => x.clientMessageId === clientMessageId)
        if (p) {
          // Keep the local preview a little longer so the confirmed bubble can swap without a flash
          if (p.previewUrl) setTimeout(() => URL.revokeObjectURL(p.previewUrl!), 30_000)
          return { ...s, [cid]: list.filter((x) => x !== p) }
        }
      }
      return s
    })
  },
  get(clientMessageId: string) {
    for (const list of Object.values(pendingStore.get())) {
      const p = list.find((x) => x.clientMessageId === clientMessageId)
      if (p) return p
    }
    return undefined
  },
}

export const usePending = (conversationId: string) => useStore(pendingStore, (s) => s[conversationId] ?? EMPTY)

// ── Typing ─────────────────────────────────────────────────────────

const NOBODY: string[] = []
export const typingStore = new Store<Record<string, string[]>>({})
const typingTimers = new Map<string, ReturnType<typeof setTimeout>>()
/** A "typing" event without a follow-up expires after this long */
export const TYPING_TTL_MS = 6_000

export function setTyping(conversationId: string, userId: string, typing: boolean) {
  const k = `${conversationId}:${userId}`
  clearTimeout(typingTimers.get(k))
  typingTimers.delete(k)
  typingStore.set((s) => {
    const cur = s[conversationId] ?? NOBODY
    const has = cur.includes(userId)
    if (typing === has) return s
    return { ...s, [conversationId]: typing ? [...cur, userId] : cur.filter((u) => u !== userId) }
  })
  if (typing)
    typingTimers.set(
      k,
      setTimeout(() => setTyping(conversationId, userId, false), TYPING_TTL_MS),
    )
}

export const useTyping = (conversationId: string) => useStore(typingStore, (s) => s[conversationId] ?? NOBODY)

// ── Read receipts (this session) ───────────────────────────────────

const NO_RECEIPTS: Record<string, string> = {}
export const receiptStore = new Store<Record<string, Record<string, string>>>({})

export function setReceipt(conversationId: string, readerId: string, readUpTo: string) {
  receiptStore.set((s) => {
    const cur = s[conversationId] ?? NO_RECEIPTS
    if (cur[readerId] && Date.parse(cur[readerId]) >= Date.parse(readUpTo)) return s
    return { ...s, [conversationId]: { ...cur, [readerId]: readUpTo } }
  })
}

export const useReceipts = (conversationId: string) => useStore(receiptStore, (s) => s[conversationId] ?? NO_RECEIPTS)

/** Delivered receipts (b909494): conversation → user → deliveredUpTo, this session */
export const deliveredStore = new Store<Record<string, Record<string, string>>>({})

export function setDelivered(conversationId: string, userId: string, upTo: string) {
  deliveredStore.set((s) => {
    const cur = s[conversationId] ?? NO_RECEIPTS
    if (cur[userId] && Date.parse(cur[userId]) >= Date.parse(upTo)) return s
    return { ...s, [conversationId]: { ...cur, [userId]: upTo } }
  })
}

export const useDelivered = (conversationId: string) =>
  useStore(deliveredStore, (s) => s[conversationId] ?? NO_RECEIPTS)

// ── Open threads ───────────────────────────────────────────────────

/** Conversations whose thread is on screen right now (visible tab) */
export const openThreads = new Set<string>()

// ── Gone conversations ─────────────────────────────────────────────

/**
 * Conversations the API answered 403/404 for (match ended, removed from a group, blocked) or that
 * a `removed` event dropped. Nothing fetches them again this session; screens show a calm state.
 */
const NONE_GONE: ReadonlySet<string> = new Set()
export const goneStore = new Store<ReadonlySet<string>>(NONE_GONE)
export function markGone(id: string) {
  goneStore.set((s) => (s.has(id) ? s : new Set([...s, id])))
}
export const isGone = (id: string) => goneStore.get().has(id)
export const useGone = (id: string) => useStore(goneStore, (s) => s.has(id))
export const useGoneSet = () => useStore(goneStore, (s) => s)
