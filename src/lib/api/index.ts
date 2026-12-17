/**
 * Data layer entry point.
 *
 *   import { api } from "@/lib/api"
 *   await api.posts.like(post.id, "🙏")
 *
 * - endpoints.ts  every ZolieAPI route (typed against src/types/api.ts)
 * - client.ts     apiFetch: token, refresh-once on 401, session events, demo routing
 * - hooks.ts      SWR hooks (useApi, useCursorList, useLoadMoreRef, prefetch, useInvalidate)
 * - optimistic.ts optimistic writes with rollback + toast
 * - upload.ts     3-step media upload
 * - errors.ts     ApiError + localized messages
 */
import * as endpoints from "./endpoints"

export const api = endpoints
export type { Page, SearchResult, SearchType } from "./endpoints"
export { ApiError, errorMessage, hasCode, isApiError } from "./errors"
export { USE_MOCKS } from "./config"
