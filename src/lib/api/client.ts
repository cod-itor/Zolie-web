/**
 * apiFetch — the single way the website talks to ZolieAPI.
 *
 * - Sends `Authorization: Bearer <Firebase ID token>` whenever someone is signed in
 *   (`auth: "none"` skips it for the public auth endpoints).
 * - On 401 INVALID_TOKEN it refreshes the token once and retries; if that fails too the
 *   session is treated as ended (Firebase revoked it, e.g. "log out of other devices").
 * - Maps `{status, code, message}` error bodies (and Retry-After) to ApiError.
 * - In demo mode the same call is answered by the in-browser fake backend (src/mocks/server.ts).
 *
 * Runs in the browser. Public reads also work on the server (no token is sent there).
 */
import type { ApiErrorBody, ErrorCode } from "@/types/api"
import { authClient } from "@/lib/auth/auth-client"
import { emitSessionEvent } from "@/lib/auth/session-events"

import { API_BASE, USE_MOCKS } from "./config"
import { ApiError } from "./errors"

export { ApiError } from "./errors"

export type Query = Record<string, string | number | boolean | null | undefined>

export interface FetchOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  query?: Query
  /** "auto" (default): send the token when signed in. "none": never. */
  auth?: "auto" | "none"
  headers?: Record<string, string>
  signal?: AbortSignal
  /** Let the request outlive the page (pagehide flushes of view counters). Body must be < 64 KB. */
  keepalive?: boolean
}

export function buildPath(path: string, query?: Query) {
  if (!query) return path
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `${path}${path.includes("?") ? "&" : "?"}${s}` : path
}

async function currentToken(force = false): Promise<string | null> {
  if (typeof window === "undefined") return null
  try {
    return await authClient().getIdToken(force)
  } catch (e) {
    if (e instanceof ApiError) throw e
    return null
  }
}

async function readError(res: Response): Promise<ApiError> {
  let body: Partial<ApiErrorBody> = {}
  try {
    body = (await res.json()) as Partial<ApiErrorBody>
  } catch {}
  const retry = Number(res.headers.get("Retry-After"))
  return new ApiError(
    body.status ?? res.status,
    (body.code as ErrorCode) ?? (res.status >= 500 ? "INTERNAL_ERROR" : "VALIDATION_FAILED"),
    body.message ?? res.statusText ?? "Request failed",
    Number.isFinite(retry) && retry > 0 ? retry : undefined,
  )
}

async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e
    throw new ApiError(0, "NETWORK_ERROR", "Network request failed")
  }
}

export async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = "auto", headers, signal, keepalive } = opts
  const fullPath = buildPath(path, query)

  if (USE_MOCKS) {
    const { handleMock } = await import("@/mocks/server")
    return handleMock<T>(method, fullPath, body)
  }

  const token = auth === "none" ? null : await currentToken()
  const init = (t: string | null): RequestInit => ({
    method,
    signal,
    keepalive,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const url = `${API_BASE}${fullPath}`
  let res = await send(url, init(token))

  if (res.status === 401 && token) {
    const err = await readError(res)
    if (err.code === "INVALID_CREDENTIALS") throw err
    // The token may simply have expired: refresh once and retry
    const fresh = await currentToken(true).catch(() => null)
    if (fresh && fresh !== token) res = await send(url, init(fresh))
    if (res.status === 401) {
      emitSessionEvent("ended")
      throw new ApiError(401, "SESSION_ENDED", "Your session ended. Log in again.")
    }
  }

  if (!res.ok) {
    const err = await readError(res)
    if (token && err.code === "ACCOUNT_SUSPENDED") emitSessionEvent("suspended")
    if (token && err.code === "PROFILE_REQUIRED") emitSessionEvent("profile-required")
    throw err
  }
  if (res.status === 204 || res.headers.get("Content-Length") === "0") return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Shorthands */
export const get = <T>(path: string, query?: Query, opts?: Omit<FetchOptions, "method" | "query">) =>
  apiFetch<T>(path, { ...opts, query })
export const post = <T = void>(path: string, body?: unknown, opts?: Omit<FetchOptions, "method" | "body">) =>
  apiFetch<T>(path, { ...opts, method: "POST", body })
export const put = <T = void>(path: string, body?: unknown, opts?: Omit<FetchOptions, "method" | "body">) =>
  apiFetch<T>(path, { ...opts, method: "PUT", body })
export const patch = <T = void>(path: string, body?: unknown, opts?: Omit<FetchOptions, "method" | "body">) =>
  apiFetch<T>(path, { ...opts, method: "PATCH", body })
export const del = <T = void>(path: string, opts?: Omit<FetchOptions, "method">) =>
  apiFetch<T>(path, { ...opts, method: "DELETE" })
