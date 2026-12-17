/**
 * Capability checks for profile features the server doesn't support yet. Each flag stays false until its
 * endpoint exists, so the UI never shows a dead button. Flip one when the backend ships it:
 *   mute      PUT/DELETE /users/{id}/mute?scope=posts|stories   + GET /me/mutes        (lists in Settings → Privacy)
 *   restrict  PUT/DELETE /users/{id}/restrict                    + GET /me/restricted
 * Story highlights are gated inside B's <StoryHighlightsRow> (src/components/stories/story-highlights.tsx).
 * Verified ticks need no flag: they show only when the API sends `verified: true`.
 */
export const ACCOUNT_FEATURES = {
  mute: true,
  restrict: true,
} as const

/** True only when the payload carries a verified flag (not in the API contract yet). */
export function isVerified(x: unknown): boolean {
  // The API field is `verified` (UserSummary + ProfileResponse, discovery release)
  if (!x || typeof x !== "object") return false
  const v = x as { verified?: unknown; isVerified?: unknown }
  return v.verified === true || v.isVerified === true
}
