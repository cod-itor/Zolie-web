"use client"

/**
 * Shared plumbing for the sign-in / sign-up screens:
 * - parseIdentifier: email OR username (same rules as the Android app)
 * - useNextPath: safe ?next= target after sign-in
 * - useSignedInRedirect: leave the auth screens once the session is ready
 * - useCountdown: resend timers for email codes
 * - signInWithToken: Firebase signInWithCustomToken + wait for the session to settle
 */
import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { ApiError } from "@/lib/api/errors"
import { authClient } from "@/lib/auth/auth-client"
import { useSession, type SessionStatus } from "@/lib/auth/session"

const USERNAME = /^[a-z0-9._]{3,30}$/
const EMAIL = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/

export const normalizeUsername = (raw: string) => raw.trim().replace(/^@/, "").toLowerCase()
export const isValidUsername = (u: string) => USERNAME.test(u)
export const isValidEmail = (e: string) => e.trim().length <= 254 && EMAIL.test(e.trim())

/** "dara.sok", "@Dara.Sok" → username; "Dara@Mail.com" → email (lowercased). Throws a VALIDATION_FAILED ApiError. */
export function parseIdentifier(raw: string): { value: string; isEmail: boolean } {
  const v = raw.trim()
  if (!v) throw new ApiError(400, "VALIDATION_FAILED", "Enter your email or username.")
  if (!v.startsWith("@") && v.includes("@")) {
    if (!isValidEmail(v)) throw new ApiError(400, "VALIDATION_FAILED", "Enter a valid email address.")
    return { value: v.toLowerCase(), isEmail: true }
  }
  const u = normalizeUsername(v)
  if (!isValidUsername(u)) throw new ApiError(400, "VALIDATION_FAILED", "Enter a valid email or username.")
  return { value: u, isEmail: false }
}

export function useNextPath(fallback = "/home") {
  const params = useSearchParams()
  const next = params.get("next")
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : fallback
}

/**
 * Leaves the auth screen when the session is settled:
 * ready → `next`, needs-profile → /signup/profile. Pass `paused` while a form is mid-flow.
 */
export function useSignedInRedirect(next: string, paused = false) {
  const { status } = useSession()
  const router = useRouter()
  useEffect(() => {
    if (paused) return
    if (status === "ready") router.replace(next)
    else if (status === "needs-profile") router.replace("/signup/profile")
  }, [status, next, paused, router])
  return status
}

export function useCountdown(initial = 0) {
  const [left, setLeft] = useState(initial)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return [left, setLeft] as const
}

/** Waits until the session leaves "loading" after a sign-in (or times out). */
export function useSessionSettled() {
  const { status } = useSession()
  const ref = useRef<SessionStatus>(status)
  useEffect(() => {
    ref.current = status
  }, [status])
  return () =>
    new Promise<SessionStatus>((resolve) => {
      const start = Date.now()
      const tick = () => {
        if ((ref.current !== "loading" && ref.current !== "signed-out") || Date.now() - start > 10_000)
          resolve(ref.current)
        else setTimeout(tick, 50)
      }
      tick()
    })
}

export const signInWithToken = (token: string, remember = true) => authClient().signInWithCustomToken(token, remember)

export const maskEmail = (email: string) => {
  const [name, domain] = email.split("@")
  if (!domain) return email
  return `${name[0]}•••${name.length > 4 ? name.slice(-2) : ""}@${domain}`
}

export const formatClock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`
