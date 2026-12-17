/**
 * Where the app gets its data.
 *
 * - No NEXT_PUBLIC_ZOLIE_API_URL set  -> demo mode with the typed mock data in src/mocks.
 * - NEXT_PUBLIC_ZOLIE_API_URL set      -> every service in src/lib/api calls ZolieAPI.
 *   Set NEXT_PUBLIC_USE_MOCKS=true to force demo mode even when a URL is set.
 */
export const API_URL = (process.env.NEXT_PUBLIC_ZOLIE_API_URL ?? "").replace(/\/$/, "")

export const USE_MOCKS = !API_URL || process.env.NEXT_PUBLIC_USE_MOCKS === "true"

/** Fixed clock for demo mode, so "2h ago" etc. always match the design. Sun 15 Nov 2026, 7:00 PM Phnom Penh. */
export const DEMO_NOW = Date.parse("2026-11-15T19:00:00+07:00")
