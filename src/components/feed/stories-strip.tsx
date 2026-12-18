"use client"

/**
 * Story rings (GET /stories/feed → keys.storyRings): "Your story" first (create bubble, or your own
 * ring with a + to add more), then unseen rings, then seen. Hover / focus prefetches that person's
 * stories so the viewer opens instantly, and the avatar morphs into the viewer (<ViewTransition>).
 */
import { useEffect, useMemo, ViewTransition } from "react"
import Link from "next/link"
import { unstable_serialize, useSWRConfig } from "swr"
import { Plus } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { StoryRingSkeleton } from "@/components/clips/page-skeletons"
import { api } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type { StoryResponse, StoryRingResponse, UserSummaryResponse } from "@/types/api"

import { ringsAfterNewStory, ringsAfterRemoved, ringStyle, sortRings } from "@/components/stories/story-utils"

/** Shared hook for the rings (strip, right rail, viewer auto-advance all read the same cache). */
export function useStoryRings(enabled = true) {
  const me = useMaybeMe()
  const res = useApi(enabled && me ? keys.storyRings : null, () => api.stories.feed())
  const rings = res.data ? sortRings(res.data, me?.id) : undefined
  return { ...res, rings, me }
}

/** Story ids already handled (strip and viewer may both be listening). */
const handledNew = new Set<string>()

/**
 * Live story updates (`stories` events) written straight into the cache:
 * new_story → fetch that one story, add it to the person's list and bump / add the ring;
 * story_removed → drop it from the list and the ring. `onRemoved` runs before the cache edit
 * (the viewer uses it to skip ahead when the open story disappears).
 */
export function useStoryLiveUpdates(onRemoved?: (e: { storyId: string; authorId: string }) => void) {
  const { mutate, cache } = useSWRConfig()
  const me = useMaybeMe()
  useRealtime("stories", (e) => {
    if (e.type === "new_story") {
      if (handledNew.has(e.storyId)) return
      handledNew.add(e.storyId)
      api.stories
        .get(e.storyId)
        .then((story) => {
          const known = (
            cache.get(unstable_serialize(keys.userStories(e.authorId)))?.data as StoryResponse[] | undefined
          )?.some((s) => s.id === story.id)
          void mutate<StoryResponse[]>(
            keys.userStories(e.authorId),
            (all) => (all && !all.some((s) => s.id === story.id) ? [...all, story] : all),
            { revalidate: false },
          )
          if (!known)
            void mutate<StoryRingResponse[]>(
              keys.storyRings,
              (rings) => (rings ? ringsAfterNewStory(rings, story, me?.id) : rings),
              {
                revalidate: false,
              },
            )
        })
        .catch(() => handledNew.delete(e.storyId))
    } else {
      onRemoved?.(e)
      const cached = cache.get(unstable_serialize(keys.userStories(e.authorId)))?.data as StoryResponse[] | undefined
      const remaining = cached?.filter((s) => s.id !== e.storyId) ?? null
      if (cached && remaining?.length === cached.length) return // already gone
      void mutate<StoryResponse[]>(keys.userStories(e.authorId), (all) => all?.filter((s) => s.id !== e.storyId), {
        revalidate: false,
      })
      void mutate<StoryRingResponse[]>(
        keys.storyRings,
        (rings) => (rings ? ringsAfterRemoved(rings, e.authorId, remaining) : rings),
        {
          revalidate: false,
        },
      )
    }
  })
  // Missed events while offline: resync the rings once
  useRealtime("reconnected", () => void mutate(keys.storyRings))
}

export const prefetchStories = (userId: string) => prefetch(keys.userStories(userId), () => api.users.stories(userId))

/** Whether this person's strip had friend rings last time (null = unknown). Avoids a skeleton that then disappears. */
const ringsMemoKey = (uid: string) => `zolie-has-rings:${uid}`
function readHadRings(uid: string): boolean | null {
  try {
    const v = localStorage.getItem(ringsMemoKey(uid))
    return v === "1" ? true : v === "0" ? false : null
  } catch {
    return null
  }
}

export function StoriesStrip({ className }: { className?: string }) {
  const { t, locale } = useLocale()
  const { rings, me, isLoading, error } = useStoryRings()
  useStoryLiveUpdates()
  const others = me ? (rings?.filter((r) => r.user.id !== me.id) ?? []) : []
  const hasOthers = rings ? others.length > 0 : null
  // Remember for next time whether there was anything to show
  useEffect(() => {
    if (!me || hasOthers === null) return
    try {
      localStorage.setItem(ringsMemoKey(me.id), hasOthers ? "1" : "0")
    } catch {}
  }, [me, hasOthers])
  // Read per person (client only; `me` is null during SSR and hydration)
  const meId = me?.id
  const hadRings = useMemo(() => (meId ? readHadRings(meId) : null), [meId])
  if (!me) return null

  const mine = rings?.find((r) => r.user.id === me.id)
  // Only "Your story" (no friend stories): hide the strip — "Add story" lives in the Create menu
  if (rings && others.length === 0) return null
  // Known empty last time: no skeleton box (so the feed doesn't jump up); rings appearing later just insert it
  if (!rings && hadRings === false) return null

  return (
    <nav
      aria-label={t({ en: "Stories", km: "រឿង" })}
      className={cn("-mx-4 scrollbar-none overflow-x-auto px-4", className)}
    >
      <ul className="flex gap-2 py-1">
        <li>
          <YourStory me={me} ring={mine} />
        </li>
        {isLoading && !rings
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i}>
                <StoryRingSkeleton />
              </li>
            ))
          : others.map((r, i) => (
              <li key={r.user.id} className="animate-scale-in" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                <StoryRingBubble ring={r} />
              </li>
            ))}
        {error && !rings && (
          <li lang={locale} className="flex items-center px-2 text-caption text-faint">
            {t({ en: "Stories didn’t load", km: "មិនអាចផ្ទុករឿងបានទេ" })}
          </li>
        )}
      </ul>
    </nav>
  )
}

/** One ring: avatar with unseen / close-friends / seen ring → /stories/{username}. */
export function StoryRingBubble({ ring, size = 68 }: { ring: StoryRingResponse; size?: number }) {
  const { t } = useLocale()
  const u = ring.user
  return (
    <Link
      href={`/stories/${u.username}`}
      onMouseEnter={() => prefetchStories(u.id)}
      onFocus={() => prefetchStories(u.id)}
      onTouchStart={() => prefetchStories(u.id)}
      aria-label={`${u.displayName}${ring.hasUnseen ? ` · ${t({ en: "new story", km: "រឿងថ្មី" })}` : ""}`}
      className="group flex w-[76px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <ViewTransition name={`story-${u.id}`} share={{ tab: "none", default: "morph" }} default="none">
        <span className="block rounded-full transition-transform duration-micro group-hover:scale-[1.04] group-active:scale-95">
          <UserAvatar src={u.avatarUrl} alt="" size={size} ring={ringStyle(ring)} />
        </span>
      </ViewTransition>
      <span
        className={cn("w-full truncate text-center text-caption", ring.hasUnseen ? "text-foreground" : "text-faint")}
      >
        {u.username}
      </span>
    </Link>
  )
}

function YourStory({ me, ring }: { me: UserSummaryResponse; ring?: StoryRingResponse }) {
  const { t, locale } = useLocale()
  const label = t({ en: "Your story", km: "រឿងរបស់អ្នក" })
  return (
    <div className="relative flex w-[76px] flex-col items-center gap-1.5">
      {ring ? (
        <Link
          href={`/stories/${me.username}`}
          onMouseEnter={() => prefetchStories(me.id)}
          onFocus={() => prefetchStories(me.id)}
          aria-label={t({ en: "View your story", km: "មើលរឿងរបស់អ្នក" })}
          className="group rounded-full outline-none focus-visible:shadow-focus"
        >
          <ViewTransition name={`story-${me.id}`} share={{ tab: "none", default: "morph" }} default="none">
            <span className="block rounded-full transition-transform duration-micro group-hover:scale-[1.04] group-active:scale-95">
              <UserAvatar src={me.avatarUrl} alt="" size={68} ring={ring.isCloseFriends ? "close-friends" : "story"} />
            </span>
          </ViewTransition>
        </Link>
      ) : (
        <Link
          href="/stories/create"
          aria-label={t({ en: "Add to your story", km: "បន្ថែមទៅរឿងរបស់អ្នក" })}
          className="group rounded-full outline-none focus-visible:shadow-focus"
        >
          <span className="block rounded-full transition-transform duration-micro group-hover:scale-[1.04] group-active:scale-95">
            <UserAvatar src={me.avatarUrl} alt="" size={68} />
          </span>
        </Link>
      )}
      <Link
        href="/stories/create"
        aria-label={t({ en: "Add to your story", km: "បន្ថែមទៅរឿងរបស់អ្នក" })}
        tabIndex={ring ? 0 : -1}
        className="absolute top-[46px] right-1 flex size-6 press items-center justify-center rounded-full border-2 border-surface bg-primary text-white outline-none focus-visible:shadow-focus"
      >
        <Plus className="size-3.5" strokeWidth={3} aria-hidden="true" />
      </Link>
      <span lang={locale} className="w-full truncate text-center text-caption text-foreground">
        {label}
      </span>
    </div>
  )
}
