/**
 * Capability checks for profile features the server doesn't support yet. Each flag stays false until its
 * endpoint exists, so the UI never shows a dead button. Flip one when the backend ships it:
 *   mute      PUT/DELETE /users/{id}/mute?scope=posts|stories   + GET /me/mutes        (lists in Settings → Privacy)
 *   restrict  PUT/DELETE /users/{id}/restrict                    + GET /me/restricted
 *   highlights  story highlights row under the bio (B's component; wired via ProfileHighlightsSlot)
 * Verified ticks need no flag: they show only when the API sends `isVerified: true`.
 */
export const ACCOUNT_FEATURES = {
  mute: false,
  restrict: false,
  highlights: false,
} as const

/** True only when the payload carries a verified flag (not in the API contract yet). */
export function isVerified(x: unknown): boolean {
  return !!x && typeof x === "object" && (x as { isVerified?: unknown }).isVerified === true
}
