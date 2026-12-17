/**
 * Tiny router for the demo backend. Routes use the real ZolieAPI paths (relative to /api/v1)
 * and must return the real JSON shapes from src/types/api.ts.
 *
 *   route("PUT", "/posts/:id/like", ({ params, body }) => ({ liked: true, reaction: body.reaction, likeCount: 1 }))
 */
import type { CursorPage, ErrorCode } from "@/types/api"
import { ApiError } from "@/lib/api/errors"

export interface MockContext {
  method: string
  params: Record<string, string>
  query: URLSearchParams
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any
}

export type MockHandler = (ctx: MockContext) => unknown

export interface MockRoute {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  path: string
  handler: MockHandler
}

export const route = (method: MockRoute["method"], path: string, handler: MockHandler): MockRoute => ({
  method,
  path,
  handler,
})

export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/").filter(Boolean)
  const b = path.split("/").filter(Boolean)
  if (a.length !== b.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i])
    else if (a[i] !== b[i]) return null
  }
  return params
}

/** Cursor-page a full list the way the backend does (`?cursor=&limit=`, default 20). */
export function paginate<T>(all: T[], query: URLSearchParams, defaultLimit = 20): CursorPage<T> {
  const limit = Math.max(1, Math.min(Number(query.get("limit")) || defaultLimit, 50))
  const start = Number(query.get("cursor")) || 0
  const items = all.slice(start, start + limit)
  const next = start + limit < all.length ? String(start + limit) : null
  return { items, nextCursor: next }
}

export const fail = (status: number, code: ErrorCode, message: string): never => {
  throw new ApiError(status, code, message)
}

/** Demo clock-relative ISO date: ago(90) = 90 minutes before the demo "now". */
export const DEMO_NOW_MS = Date.parse("2026-11-15T19:00:00+07:00")
export const ago = (minutes: number) => new Date(DEMO_NOW_MS - minutes * 60_000).toISOString()
export const ahead = (minutes: number) => new Date(DEMO_NOW_MS + minutes * 60_000).toISOString()
