/**
 * Demo backend: answers apiFetch() calls in demo mode (no NEXT_PUBLIC_ZOLIE_API_URL, or
 * NEXT_PUBLIC_USE_MOCKS=true). Loaded with a dynamic import, so it never ships in the
 * real-API bundle's main chunk. Each area keeps its routes in ./routes/<area>.ts.
 */
import { ApiError } from "@/lib/api/errors"

import { matchPath, type MockRoute } from "./router"
import { routes as account } from "./routes/account"
import { routes as chat } from "./routes/chat"
import { routes as core } from "./routes/core"
import { routes as discover } from "./routes/discover"
import { routes as feed } from "./routes/feed"
import { routes as media } from "./routes/media"

const ROUTES: MockRoute[] = [...core, ...feed, ...media, ...chat, ...account, ...discover]

const latency = () => new Promise((r) => setTimeout(r, 120 + Math.random() * 180))

export async function handleMock<T>(method: string, fullPath: string, body: unknown): Promise<T> {
  await latency()
  const [path, qs = ""] = fullPath.split("?")
  const query = new URLSearchParams(qs)
  for (const r of ROUTES) {
    if (r.method !== method) continue
    const params = matchPath(r.path, path)
    if (!params) continue
    const result = await r.handler({
      method,
      params,
      query,
      body: body === undefined ? undefined : structuredClone(body),
    })
    return (result === undefined ? undefined : structuredClone(result)) as T
  }
  throw new ApiError(404, "NOT_FOUND", `Demo mode has no data for ${method} ${path}`)
}
