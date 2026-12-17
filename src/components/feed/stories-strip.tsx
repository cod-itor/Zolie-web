"use client"

/**
 * Story rings (GET /stories/feed → keys.storyRings): "Your story" first (create bubble, or your own
 * ring with a + to add more), then unseen rings, then seen. Hover / focus prefetches that person's
 * stories so the viewer opens instantly, and the avatar morphs into the viewer (<ViewTransition>).
 */
import { ViewTransition } from "react"
import Link from "next/link"
import { Plus } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { StoryRingResponse, UserSummaryResponse } from "@/types/api"

import { ringStyle, sortRings } from "@/components/stories/story-utils"

/** Shared hook for the rings (strip, right rail, viewer auto-advance all read the same cache). */
export function useStoryRings(enabled = true) {
  const me = useMaybeMe()
  const res = useApi(enabled && me ? keys.storyRings : null, () => api.stories.feed())
  const rings = res.data ? sortRings(res.data, me?.id) : undefined
  return { ...res, rings, me }
}

export const prefetchStories = (userId: string) => prefetch(keys.userStories(userId), () => api.users.stories(userId))

export function StoriesStrip({ className }: { className?: string }) {
  const { t, locale } = useLocale()
  const { rings, me, isLoading, error } = useStoryRings()
  if (!me) return null

  const mine = rings?.find((r) => r.user.id === me.id)
  const others = rings?.filter((r) => r.user.id !== me.id) ?? []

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
              <li key={i} className="flex w-[76px] flex-col items-center gap-1.5" aria-hidden="true">
                <Skeleton className="size-[68px] rounded-full" />
                <Skeleton className="h-3 w-12 rounded-full" />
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
      <ViewTransition name={`story-${u.id}`} share="morph" default="none">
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
          <ViewTransition name={`story-${me.id}`} share="morph" default="none">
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
