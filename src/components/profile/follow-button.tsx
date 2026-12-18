"use client"

/**
 * Follow / Following / Requested / Follow back toggle (cross-area contract, used by feed, Clips, messages).
 *
 *   <FollowButton userId={u.id} name={u.displayName} status={profile.followStatus} followsMe={profile.followsMe} />
 *
 * - Optimistic: PUT /users/{id}/follow (follow) or DELETE (unfollow / cancel a request), rolled back with a toast.
 * - Private accounts: the server answers "requested"; tapping again cancels the request (DELETE).
 * - Reconciles with the server's FollowResponse and patches any cached profile of this user
 *   (keys.profile) so the profile header, counts and other buttons agree without a refetch.
 * - Guests get the join prompt (useAuthGate).
 */
import { startTransition, useEffect, useRef, useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Check, Clock, UserPlus } from "lucide-react"

import { useAuthGate } from "@/components/guest/auth-gate"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { optimistic } from "@/lib/api/optimistic"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { FollowStatus, ProfileResponse } from "@/types/api"

/** Run after the browser has painted the current frame (rAF → task). */
const afterPaint = (fn: () => void) =>
  typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => setTimeout(fn, 0)) : setTimeout(fn, 0)

/** Pure: the next status we show right away when the button is pressed. */
export function nextFollowStatus(current: FollowStatus): FollowStatus {
  return current === "none" ? "following" : "none"
}

/** Pure: how the follower count changes between two statuses (only "following" counts). */
export function followerDelta(from: FollowStatus, to: FollowStatus): number {
  return (to === "following" ? 1 : 0) - (from === "following" ? 1 : 0)
}

/** Pure: apply a new follow status to a cached profile. */
export function withFollowStatus(p: ProfileResponse, to: FollowStatus): ProfileResponse {
  if (p.followStatus === to) return p
  return {
    ...p,
    followStatus: to,
    followerCount: Math.max(0, p.followerCount + followerDelta(p.followStatus, to)),
  }
}

export function FollowButton({
  userId,
  name,
  status,
  followsMe,
  size = "default",
  tone = "solid",
  onChange,
  className,
}: {
  userId: string
  name: string
  status: FollowStatus
  followsMe?: boolean
  size?: "sm" | "default"
  /** "soft" for lists (brand-soft Follow): one filled brand button per view — filled stays for profile headers */
  tone?: "solid" | "soft"
  onChange?: (s: FollowStatus) => void
  className?: string
}) {
  const { t, locale } = useLocale()
  const gate = useAuthGate()
  const { mutate } = useSWRConfig()
  const { me, setMe } = useSession()
  const meRef = useRef(me)
  useEffect(() => {
    meRef.current = me
  }, [me])
  const [state, setState] = useState<FollowStatus>(status)
  const busy = useRef(false)

  // The parent's status wins when it changes (e.g. after a list refresh) — adjust during render
  const [prevProp, setPrevProp] = useState(status)
  if (status !== prevProp) {
    setPrevProp(status)
    setState(status)
  }

  /**
   * Patch every cached profile of this user — after the next paint, so the button's own morph is the
   * only work in the tap's frame (the profile header + counts re-render a frame later).
   */
  const patchProfiles = (to: FollowStatus) =>
    afterPaint(
      () =>
        void mutate<ProfileResponse>(
          (key) => Array.isArray(key) && key[0] === "profile",
          (p) => (p && p.id === userId ? withFollowStatus(p, to) : p),
          { revalidate: false },
        ),
    )

  async function toggle() {
    if (gate({ action: "follow", name: name.split(" ")[0] })) return
    if (busy.current) return
    busy.current = true
    const before = state
    const optimisticNext = nextFollowStatus(before)
    await optimistic({
      apply: () => {
        setState(optimisticNext)
        patchProfiles(optimisticNext)
      },
      rollback: () => {
        setState(before)
        patchProfiles(before)
      },
      request: () => (before === "none" ? api.users.follow(userId) : api.users.unfollow(userId)),
      onSuccess: (res) => {
        setState(res.followStatus)
        patchProfiles(res.followStatus)
        onChange?.(res.followStatus)
        // followingCount moved on: anything reading /me (Home's Welcome card) updates, wherever the follow happened.
        // Patched locally (no /me round-trip) after the morph has painted, as a transition: the session context
        // re-renders the whole app, so it must never run in the tap's frame.
        const d = followerDelta(before, res.followStatus)
        if (d)
          afterPaint(() =>
            startTransition(() => {
              const cur = meRef.current
              if (cur) setMe({ ...cur, followingCount: Math.max(0, cur.followingCount + d) })
            }),
          )
        if (res.followStatus === "requested" && before === "none") {
          toast(t({ en: `Follow request sent to ${name}`, km: `បានផ្ញើសំណើតាមដានទៅ ${name}` }))
        }
      },
      failMessage:
        before === "none"
          ? t({ en: `Couldn’t follow ${name}`, km: `មិនអាចតាមដាន ${name} បានទេ` })
          : t({ en: "Couldn’t update follow", km: "មិនអាចប្តូរការតាមដានបានទេ" }),
      locale,
    })
    busy.current = false
  }

  const label =
    state === "following"
      ? t({ en: "Following", km: "កំពុងតាមដាន" })
      : state === "requested"
        ? t({ en: "Requested", km: "បានស្នើ" })
        : followsMe
          ? t({ en: "Follow back", km: "តាមដានវិញ" })
          : t({ en: "Follow", km: "តាមដាន" })

  const Icon = state === "following" ? Check : state === "requested" ? Clock : UserPlus

  return (
    <Button
      type="button"
      size={size}
      variant={
        state === "none" ? (tone === "soft" ? "secondary" : "default") : tone === "soft" ? "outline" : "secondary"
      }
      aria-pressed={state !== "none"}
      aria-label={
        state === "requested"
          ? t({ en: `Cancel follow request to ${name}`, km: `បោះបង់សំណើតាមដាន ${name}` })
          : state === "following"
            ? t({ en: `Unfollow ${name}`, km: `ឈប់តាមដាន ${name}` })
            : t({ en: `Follow ${name}`, km: `តាមដាន ${name}` })
      }
      onClick={() => void toggle()}
      className={cn("press duration-standard", className)}
    >
      {/* key = state → the icon + label re-mount and pop in: a quick morph between states */}
      <span key={state} lang={locale} className="inline-flex animate-scale-in items-center gap-1.5">
        <Icon aria-hidden="true" />
        {label}
      </span>
    </Button>
  )
}
