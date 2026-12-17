/**
 * Signals from the API layer to the session (AuthProvider):
 * - "ended": the token was rejected even after a refresh (signed out elsewhere, revoked, deleted)
 * - "suspended": a call answered 403 ACCOUNT_SUSPENDED
 * - "profile-required": a call answered 403 PROFILE_REQUIRED (Firebase account without a Zolie profile)
 */
export type SessionEvent = "ended" | "suspended" | "profile-required"

const target = typeof EventTarget === "undefined" ? null : new EventTarget()

export function emitSessionEvent(type: SessionEvent) {
  target?.dispatchEvent(new Event(type))
}

export function onSessionEvent(type: SessionEvent, cb: () => void) {
  target?.addEventListener(type, cb)
  return () => target?.removeEventListener(type, cb)
}
