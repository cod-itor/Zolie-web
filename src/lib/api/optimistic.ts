"use client"

import { toast } from "sonner"

import { errorMessage, hasCode, type Locale } from "./errors"

/**
 * Optimistic write: update the UI first, send the request, roll back + toast if it fails.
 *
 *   await optimistic({
 *     apply: () => setSaved(true),
 *     rollback: () => setSaved(false),
 *     request: () => api.posts.save(post.id),
 *     onSuccess: (res) => setSaved(res.saved),   // reconcile with the server's answer
 *     failMessage: "Couldn’t save this post",
 *   })
 *
 * SESSION_ENDED / ACCOUNT_SUSPENDED are handled globally by the AuthProvider, so no toast for those.
 */
export async function optimistic<T>({
  apply,
  rollback,
  request,
  onSuccess,
  failMessage,
  locale = "en",
}: {
  apply: () => void
  rollback: () => void
  request: () => Promise<T>
  onSuccess?: (result: T) => void
  failMessage?: string
  locale?: Locale
}): Promise<T | undefined> {
  apply()
  try {
    const result = await request()
    onSuccess?.(result)
    return result
  } catch (e) {
    rollback()
    if (!hasCode(e, "SESSION_ENDED", "ACCOUNT_SUSPENDED")) {
      toast.error(failMessage ?? errorMessage(e, locale), {
        description: failMessage ? errorMessage(e, locale) : undefined,
      })
    }
    return undefined
  }
}

/** Random UUID for clientMessageId / Idempotency-Key (so retries never create duplicates). */
export function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ ((Math.random() * 16) >> (Number(c) / 4))).toString(16),
  )
}
