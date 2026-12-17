"use client"

/**
 * Session state for the whole app.
 *
 *   const { status, me, account, refreshMe, signOut } = useSession()
 *
 * status:
 *   "loading"        restoring the Firebase session / loading /me
 *   "signed-out"     nobody signed in (guest)
 *   "needs-profile"  signed in to Firebase but no Zolie profile yet (403 PROFILE_REQUIRED) → /signup/profile
 *   "suspended"      /me says status "suspended" (or a call answered 403 ACCOUNT_SUSPENDED)
 *   "ready"          signed in with a profile; `me` is set
 *   "error"          /me failed for another reason (offline, 5xx) — `retry()` tries again
 *
 * Signing in or out clears the SWR cache so nothing per-viewer leaks between accounts.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"

import type { MeResponse } from "@/types/api"
import { me as meApi } from "@/lib/api/endpoints"
import { hasCode } from "@/lib/api/errors"
import { useLocale } from "@/lib/i18n/locale"

import { authClient, type AuthAccount } from "./auth-client"
import { writeAuthHint } from "./session-hint"
import { onSessionEvent } from "./session-events"

export type SessionStatus = "loading" | "signed-out" | "needs-profile" | "suspended" | "ready" | "error"

export interface Session {
  status: SessionStatus
  account: AuthAccount | null
  me: MeResponse | null
  error: unknown
  isAdmin: boolean
  /** Re-read /me (after profile edits, settings, suspension changes). Returns the new value. */
  refreshMe: () => Promise<MeResponse | null>
  /** Replace `me` locally after a PATCH /me that already returned the new value. */
  setMe: (me: MeResponse) => void
  /** Re-read the Firebase account (e.g. after email verification). */
  reloadAccount: () => Promise<void>
  retry: () => void
  /** Firebase sign-out + clear every cached response. */
  signOut: (opts?: { reason?: "ended" | "user" }) => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { mutate } = useSWRConfig()
  const { adoptLocale } = useLocale()
  const [status, setStatus] = useState<SessionStatus>("loading")
  const [account, setAccount] = useState<AuthAccount | null>(null)
  const [me, setMeState] = useState<MeResponse | null>(null)
  const [error, setError] = useState<unknown>(null)
  const uidRef = useRef<string | null | undefined>(undefined)
  const loadSeq = useRef(0)

  /**
   * Drop every cached response (account switched: per-viewer fields changed).
   * Refetch what's on screen only when someone signed IN — after a sign-out that would just
   * send token-less requests (401s) from screens that are about to unmount.
   */
  const clearCache = useCallback(
    (revalidate: boolean) => {
      void mutate(() => true, undefined, { revalidate })
    },
    [mutate],
  )

  const loadMe = useCallback(async (): Promise<MeResponse | null> => {
    const seq = ++loadSeq.current
    try {
      const m = await meApi.get()
      if (seq !== loadSeq.current) return m
      setMeState(m)
      setError(null)
      setStatus(m.status === "suspended" ? "suspended" : "ready")
      if (m.settings?.locale) adoptLocale(m.settings.locale)
      return m
    } catch (e) {
      if (seq !== loadSeq.current) return null
      if (hasCode(e, "PROFILE_REQUIRED")) {
        setMeState(null)
        setStatus("needs-profile")
      } else if (hasCode(e, "SESSION_ENDED", "INVALID_TOKEN", "AUTH_REQUIRED")) {
        // handled by the "ended" event
      } else {
        setError(e)
        setStatus("error")
      }
      return null
    }
  }, [adoptLocale])

  useEffect(() => {
    const unsub = authClient().onChange((a) => {
      setAccount(a)
      const uid = a?.uid ?? null
      if (uid === uidRef.current) return // token refresh only
      // The first callback only restores the session: requests already waited for it (getIdToken awaits
      // authStateReady), so nothing cached is stale. Clear only when the account really changes.
      if (uidRef.current !== undefined) clearCache(a !== null)
      uidRef.current = uid
      if (!a) {
        loadSeq.current++
        setMeState(null)
        setStatus("signed-out")
        return
      }
      setStatus("loading")
      void loadMe()
    })
    return unsub
  }, [clearCache, loadMe])

  const signOut = useCallback(
    async (opts?: { reason?: "ended" | "user" }) => {
      loadSeq.current++
      // Mark signed-out first: account-only hooks switch their keys off before anything can refetch,
      // and the onChange(null) that follows Firebase's signOut becomes a no-op.
      uidRef.current = null
      setMeState(null)
      setAccount(null)
      setStatus("signed-out")
      clearCache(false)
      await authClient()
        .signOut()
        .catch(() => {})
      try {
        sessionStorage.removeItem("zolie-signup")
      } catch {}
      if (opts?.reason === "ended") toast("Your session ended. Log in again to continue.")
    },
    [clearCache],
  )

  useEffect(() => {
    const offEnded = onSessionEvent("ended", () => void signOut({ reason: "ended" }))
    const offSuspended = onSessionEvent("suspended", () => void loadMe())
    const offProfile = onSessionEvent("profile-required", () => setStatus("needs-profile"))
    return () => {
      offEnded()
      offSuspended()
      offProfile()
    }
  }, [signOut, loadMe])

  const reloadAccount = useCallback(async () => {
    const a = await authClient().reload()
    setAccount(a)
  }, [])

  // Remember in/out for the next visit, so the shell can be chosen before the session is restored
  useEffect(() => {
    if (status === "ready" || status === "suspended" || status === "needs-profile") writeAuthHint(true, me?.username)
    else if (status === "signed-out") writeAuthHint(false)
  }, [status, me?.username])

  const value = useMemo<Session>(
    () => ({
      status,
      account,
      me,
      error,
      isAdmin: me?.role === "admin",
      refreshMe: loadMe,
      setMe: (m) => {
        setMeState(m)
        setStatus(m.status === "suspended" ? "suspended" : "ready")
      },
      reloadAccount,
      retry: () => {
        setStatus("loading")
        void loadMe()
      },
      signOut,
    }),
    [status, account, me, error, loadMe, reloadAccount, signOut],
  )

  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession(): Session {
  const s = useContext(SessionContext)
  if (!s) throw new Error("useSession must be used inside <SessionProvider>")
  return s
}

/** The signed-in profile. Only call below the app gate (status "ready"). */
export function useMe(): MeResponse {
  const { me } = useSession()
  if (!me) throw new Error("useMe() needs a signed-in session")
  return me
}

/** `me` or null — safe anywhere (guest screens, shared components). */
export function useMaybeMe(): MeResponse | null {
  return useSession().me
}
