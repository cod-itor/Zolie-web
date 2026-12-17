"use client"

/**
 * "Was this browser signed in last time?" — a persisted hint (in/out plus the public @username, nothing
 * else) so the shell can be chosen before Firebase has restored the session and /me has answered. While the session is loading,
 * a returning member sees the app shell skeleton (Create button, bottom bar, page skeleton) instead of a
 * guest-looking shell that swaps a second later.
 *
 * The server never knows the hint (null), so the prerendered HTML is the signed-in skeleton (most visits to
 * app routes are members); the client snapshot takes over right after hydration.
 */
import { useSyncExternalStore } from "react"

const KEY = "zolie-signed-in"
const listeners = new Set<() => void>()

// Stored as "0" (signed out) or "1:<username>" (signed in)
function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const parse = (v: string | null): boolean | null => (v === "0" ? false : v?.startsWith("1") ? true : null)

export function readAuthHint(): boolean | null {
  return parse(readRaw())
}

export function writeAuthHint(signedIn: boolean, username?: string) {
  const next = signedIn ? `1:${username ?? ""}` : "0"
  try {
    if (readRaw() === next) return
    localStorage.setItem(KEY, next)
  } catch {
    return
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) l()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener("storage", onStorage)
  }
}

/** true / false from the last session in this browser, null when unknown (first visit, server render). */
export function useAuthHint(): boolean | null {
  return parse(useSyncExternalStore(subscribe, readRaw, () => null))
}

/** The last signed-in @username (for the Profile link while the session restores), or null. */
export function useHintUsername(): string | null {
  const v = useSyncExternalStore(subscribe, readRaw, () => null)
  return v?.startsWith("1:") && v.length > 2 ? v.slice(2) : null
}
