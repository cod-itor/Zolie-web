"use client"

/**
 * First run on Home (design audit §3):
 *   <WelcomeCard />       dismissible checklist for new accounts: Add a photo · Follow 3 people · Share your first post.
 *                         Each step ticks off from /me (avatarUrl, followingCount, postCount). Gone when all are done or
 *                         when dismissed (remembered per user).
 *   <SuggestedRow />      "Suggested for you" (GET /users/suggested) for low-follow accounts, with Follow buttons.
 *                         Hidden on error or when empty.
 */
import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { Camera, Check, PenSquare, UserPlus, X } from "lucide-react"
import { cn } from "@/lib/utils"

import { FollowButton } from "@/components/profile/follow-button"
import { VerifiedBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useSession } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { FollowStatus, MeResponse, SuggestedUserResponse } from "@/types/api"

/** Accounts following fewer than this get the first-run helpers (and "For you" as the default tab). */
export const LOW_FOLLOW = 10
const NEW_ACCOUNT_DAYS = 30

// ── Dismissal (per user, localStorage, tolerant of blocked storage) ───────────

const dismissKey = (id: string) => `zolie-welcome-dismissed:${id}`
const listeners = new Set<() => void>()
const readDismissed = (id: string) => {
  try {
    return localStorage.getItem(dismissKey(id)) === "1"
  } catch {
    return false
  }
}
function useDismissed(id: string | undefined) {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => (id ? readDismissed(id) : true),
    () => true,
  )
}
function dismiss(id: string) {
  try {
    localStorage.setItem(dismissKey(id), "1")
  } catch {}
  listeners.forEach((l) => l())
}

/** The three steps, from real data. */
export function welcomeSteps(me: Pick<MeResponse, "avatarUrl" | "followingCount" | "postCount">) {
  return [
    {
      id: "photo",
      done: !!me.avatarUrl,
      label: { en: "Add a profile photo", km: "បន្ថែមរូបប្រវត្តិរូប" },
      href: "/settings/profile",
      icon: Camera,
    },
    {
      id: "follow",
      done: me.followingCount >= 3,
      label: {
        en: `Follow 3 people${me.followingCount > 0 && me.followingCount < 3 ? ` (${me.followingCount}/3)` : ""}`,
        km: `តាមដានមនុស្ស ៣ នាក់${me.followingCount > 0 && me.followingCount < 3 ? ` (${me.followingCount}/3)` : ""}`,
      },
      href: "#suggested",
      icon: UserPlus,
    },
    {
      id: "post",
      done: me.postCount > 0,
      label: { en: "Share your first post", km: "ចែករំលែកការបង្ហោះដំបូង" },
      href: "/create",
      icon: PenSquare,
    },
  ] satisfies { id: string; done: boolean; label: Copy; href: string; icon: typeof Camera }[]
}

export function WelcomeCard() {
  const { me } = useSession()
  const { t, locale } = useLocale()
  const dismissed = useDismissed(me?.id)
  const [now] = useState(() => Date.now())
  if (!me || dismissed) return null
  const ageDays = (now - new Date(me.createdAt).getTime()) / 86_400_000
  const steps = welcomeSteps(me)
  const done = steps.filter((s) => s.done).length
  if (done === steps.length || ageDays > NEW_ACCOUNT_DAYS) return null
  const firstName = me.displayName.split(" ")[0]

  return (
    <section
      aria-labelledby="welcome-h"
      className="relative animate-enter overflow-hidden rounded-[24px] border border-line bg-surface p-5"
    >
      <button
        type="button"
        onClick={() => dismiss(me.id)}
        aria-label={t({ en: "Dismiss", km: "បិទ" })}
        className="absolute top-3 right-3 flex size-8 press items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-subtle focus-visible:shadow-focus"
      >
        <X className="size-4" />
      </button>
      <h2 id="welcome-h" lang={locale} className="pr-10 text-title-l">
        {t({ en: `Welcome to Zolie, ${firstName}`, km: `សូមស្វាគមន៍មកកាន់ Zolie ${firstName}` })}
      </h2>
      <p lang={locale} className="mt-1 text-body-s text-muted-foreground">
        {t({
          en: `${done} of ${steps.length} done — a few steps to make Zolie feel like yours.`,
          km: `បានធ្វើ ${done} ក្នុងចំណោម ${steps.length} — ជំហានពីរបីដើម្បីឱ្យ Zolie ជារបស់អ្នក។`,
        })}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-large ease-enter"
          style={{ transform: `scaleX(${done / steps.length})` }}
        />
      </div>
      <ul className="mt-4 flex flex-col gap-1">
        {steps.map((s) => (
          <li key={s.id}>
            <Link
              href={s.href}
              aria-disabled={s.done}
              onClick={(e) => {
                if (s.done) e.preventDefault()
                if (s.href.startsWith("#")) {
                  e.preventDefault()
                  document.getElementById(s.href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              }}
              className={cn(
                "flex items-center gap-3 rounded-[16px] px-2 py-2 transition-colors duration-micro outline-none focus-visible:shadow-focus",
                s.done ? "cursor-default" : "hover:bg-subtle",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-standard",
                  s.done ? "bg-primary text-white" : "bg-brand-soft text-brand-text",
                )}
              >
                {s.done ? (
                  <Check key="done" className="size-4 animate-pop" strokeWidth={3} />
                ) : (
                  <s.icon className="size-4" />
                )}
              </span>
              <span
                lang={locale}
                className={cn("text-body-m", s.done ? "text-muted-foreground line-through" : "text-foreground")}
              >
                {t(s.label)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const REASON: Record<SuggestedUserResponse["reason"], Copy> = {
  interest: { en: "Shares your interests", km: "ចំណាប់អារម្មណ៍ដូចគ្នា" },
  nearby: { en: "Near you", km: "នៅជិតអ្នក" },
  mutual: { en: "Followed by people you know", km: "មិត្តរបស់អ្នកតាមដាន" },
  follows_you: { en: "Follows you", km: "តាមដានអ្នក" },
  popular: { en: "Popular on Zolie", km: "ពេញនិយមនៅ Zolie" },
}

/** "Suggested for you" — horizontal cards with Follow buttons. Renders nothing on error or when empty. */
export function SuggestedRow() {
  const { me, refreshMe } = useSession()
  const { t, locale } = useLocale()
  const res = useApi(me ? ["users-suggested", 12] : null, () => api.users.suggested(12), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  const [status, setStatus] = useState<Record<string, FollowStatus>>({})
  if (!me || me.followingCount >= LOW_FOLLOW) return null
  if (res.error) return null
  const items = res.data?.items ?? []
  if (!res.isLoading && items.length === 0) return null

  return (
    <section
      id="suggested"
      aria-labelledby="suggested-h"
      className="animate-fade-in scroll-mt-24 rounded-[24px] border border-line bg-surface py-4"
    >
      <h2 id="suggested-h" lang={locale} className="px-4 text-title-l">
        {t({ en: "Suggested for you", km: "ណែនាំសម្រាប់អ្នក" })}
      </h2>
      <ul className="mt-3 scrollbar-none flex gap-3 overflow-x-auto px-4 pb-1">
        {res.isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <li
                key={i}
                className="flex w-[156px] shrink-0 flex-col items-center gap-2 rounded-[18px] border border-line p-3"
              >
                <Skeleton className="size-16 rounded-full" />
                <Skeleton className="h-3.5 w-24 rounded-full" />
                <Skeleton className="h-3 w-20 rounded-full" />
                <Skeleton className="h-8 w-full rounded-full" />
              </li>
            ))
          : items.map((s, i) => {
              const u = s.user
              const verified = u.isVerified ?? u.verified
              return (
                <li
                  key={u.id}
                  style={{ "--i": i } as React.CSSProperties}
                  className="flex w-[156px] shrink-0 animate-enter flex-col items-center gap-1.5 rounded-[18px] border border-line p-3 text-center stagger"
                >
                  <Link
                    href={`/u/${u.username}`}
                    onMouseEnter={() => prefetch(keys.profile(u.username), () => api.users.profile(u.username))}
                    className="flex w-full flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
                  >
                    <UserAvatar src={u.avatarUrl} alt="" size={64} />
                    <span className="flex w-full items-center justify-center gap-1">
                      <span className="truncate text-title-s">{u.displayName}</span>
                      {verified && <VerifiedBadge />}
                    </span>
                    <span lang={locale} className="line-clamp-2 min-h-8 w-full text-caption text-faint">
                      {s.reasonLabel || t(REASON[s.reason] ?? REASON.popular)}
                    </span>
                  </Link>
                  <FollowButton
                    userId={u.id}
                    name={u.displayName}
                    status={status[u.id] ?? u.followStatus ?? "none"}
                    followsMe={s.reason === "follows_you"}
                    size="sm"
                    className="w-full"
                    onChange={(st) => {
                      setStatus((m) => ({ ...m, [u.id]: st }))
                      // Ticks "Follow 3 people" in the Welcome card from the server's count
                      void refreshMe()
                    }}
                  />
                </li>
              )
            })}
      </ul>
    </section>
  )
}
