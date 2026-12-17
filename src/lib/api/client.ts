import { API_URL } from "./config"

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = "ApiError"
  }
}

type FetchOptions = Omit<RequestInit, "body"> & { body?: unknown; token?: string }

/**
 * Thin wrapper around fetch for ZolieAPI.
 * Works on the server (Server Components) and in the browser (mutations).
 */
export async function apiFetch<T>(path: string, { body, token, headers, ...init }: FetchOptions = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let message = res.statusText
    try {
      const data = (await res.json()) as { message?: string }
      message = data.message ?? message
    } catch {}
    throw new ApiError(res.status, message)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}
