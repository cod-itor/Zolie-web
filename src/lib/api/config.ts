/**
 * Where the app gets its data.
 *
 * - NEXT_PUBLIC_ZOLIE_API_URL set (e.g. https://zolie-api.ditarector.tech) -> real ZolieAPI + Firebase Auth.
 * - No URL, or NEXT_PUBLIC_USE_MOCKS=true -> demo mode: an in-browser fake backend (src/mocks/server.ts)
 *   answers the same routes with the same JSON shapes, and sign-in is simulated.
 */
const RAW_API_URL = (process.env.NEXT_PUBLIC_ZOLIE_API_URL ?? "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "")

/** Backend host, without the /api/v1 prefix. */
export const API_URL = RAW_API_URL

/** REST base, e.g. https://zolie-api.ditarector.tech/api/v1 */
export const API_BASE = `${RAW_API_URL}/api/v1`

/** STOMP endpoint, e.g. wss://zolie-api.ditarector.tech/ws */
export const WS_URL = RAW_API_URL ? `${RAW_API_URL.replace(/^http/, "ws")}/ws` : ""

export const USE_MOCKS = !RAW_API_URL || process.env.NEXT_PUBLIC_USE_MOCKS === "true"

export const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  // Optional — no Firebase Web app is registered yet; Auth works without it.
  ...(process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? { appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID } : {}),
}

/** Fixed clock for demo mode only, so "2h ago" labels match the design. Sun 15 Nov 2026, 7:00 PM Phnom Penh. */
export const DEMO_NOW = Date.parse("2026-11-15T19:00:00+07:00")

/** Upload limits enforced by the backend. */
export const UPLOAD_LIMITS = {
  imageBytes: 10 * 1024 * 1024,
  audioBytes: 20 * 1024 * 1024,
  videoBytes: 100 * 1024 * 1024,
  reelMaxMs: 90_000,
} as const
