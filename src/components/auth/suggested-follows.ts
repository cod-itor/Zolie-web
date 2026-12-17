/**
 * Sign-up "People to follow" step: decides whether the step exists for this person.
 * The step only shows when GET /onboarding/suggested-follows answers with at least one person;
 * a missing endpoint (404), an error or an empty answer skips straight to Home.
 */
import { preload } from "swr"

import { api } from "@/lib/api"

export const SUGGESTED_FOLLOWS_KEY = ["onboarding-suggested-follows"] as const

export const fetchSuggestedFollows = () => api.onboarding.suggestedFollows()

/** Loads the suggestions into the cache (the step page reads them from there) and says if there are any. */
export async function hasSuggestedFollows(): Promise<boolean> {
  try {
    const data = await preload(SUGGESTED_FOLLOWS_KEY, fetchSuggestedFollows)
    return data.groups.some((g) => g.items.length > 0)
  } catch {
    return false
  }
}
