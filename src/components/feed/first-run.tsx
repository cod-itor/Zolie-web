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
import { Camera, Check, ChevronRight, PenSquare, Send, UserPlus, X } from "lucide-react"
import { cn } from "@/lib/utils"

import { FollowButton } from "@/components/profile/follow-button"
import { VerifiedBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { api } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useSession } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { inviteFriends } from "@/lib/invite"
import { suggestionReason } from "@/lib/suggestions"
import type { FollowStatus, MeResponse } from "@/types/api"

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

// "Invited friends" (per user): replaces "Follow 3 people" while there is nobody to suggest
const invitedKey = (id: string) => `zolie-invited:${id}`
function useInvited(id: string | undefined) {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => {
      if (!id) return false
      try {
        return localStorage.getItem(invitedKey(id)) === "1"
      } catch {
        return false
      }
    },
    () => false,
  )
}
function markInvited(id: string) {
  try {
    localStorage.setItem(invitedKey(id), "1")
  } catch {}
  listeners.forEach((l) => l())
}

/**
 * The three steps, from real data. The middle one is "Invite friends" instead of "Follow 3 people" while there
 * is nobody to suggest (or once invited) — unless following is already done; a completed step never flips back.
 */
export function welcomeSteps(
  me: Pick<MeResponse, "avatarUrl" | "followingCount" | "postCount">,
  { noSuggestions = false, invited = false }: { noSuggestions?: boolean; invited?: boolean } = {},
) {
  const invite = me.followingCount < 3 && (invited || noSuggestions)
  return [
    {
      id: "photo",
      done: !!me.avatarUrl,
      label: { en: "Add a profile photo", km: "បន្ថែមរូបប្រវត្តិរូប" },
      short: { en: "Add photo", km: "បន្ថែមរូប" },
      href: "/settings/profile",
      icon: Camera,
    },
    invite
      ? {
          id: "invite",
          done: invited,
          label: { en: "Invite friends", km: "អញ្ជើញមិត្តភក្តិ" },
          short: { en: "Invite", km: "អញ្ជើញ" },
          href: "#invite",
          icon: Send,
        }
      : {
          id: "follow",
          done: me.followingCount >= 3,
          label: {
            en: `Follow 3 people${me.followingCount > 0 && me.followingCount < 3 ? ` (${me.followingCount}/3)` : ""}`,
            km: `តាមដានមនុស្ស ៣ នាក់${me.followingCount > 0 && me.followingCount < 3 ? ` (${me.followingCount}/3)` : ""}`,
          },
          short: {
            en: `Follow 3${me.followingCount > 0 && me.followingCount < 3 ? ` (${me.followingCount})` : ""}`,
            km: "តាមដាន ៣",
          },
          href: "#suggested",
          icon: UserPlus,
        },
    {
      id: "post",
      done: me.postCount > 0,
      label: { en: "Share your first post", km: "ចែករំលែកការបង្ហោះដំបូង" },
      short: { en: "First post", km: "បង្ហោះដំបូង" },
      href: "/create",
      icon: PenSquare,
    },
  ] satisfies { id: string; done: boolean; label: Copy; short: Copy; href: string; icon: typeof Camera }[]
}

export function WelcomeCard() {
  const { me } = useSession()
  const { t, locale } = useLocale()
  const dismissed = useDismissed(me?.id)
  const invited = useInvited(me?.id)
  const [now] = useState(() => Date.now())
  // Same key + fetcher as the Suggested row (one request)
  const suggested = useApi(me ? ["users-suggested", 12] : null, () => api.users.suggested(12), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  if (!me || dismissed) return null
  const noSuggestions = !!suggested.error || (!!suggested.data && suggested.data.items.length === 0)
  const ageDays = (now - new Date(me.createdAt).getTime()) / 86_400_000
  const steps = welcomeSteps(me, { noSuggestions, invited })
  const userId = me.id
  async function invite() {
    if (await inviteFriends(t)) markInvited(userId)
  }
  const done = steps.filter((s) => s.done).length
  if (done === steps.length || ageDays > NEW_ACCOUNT_DAYS) return null
  const firstName = me.displayName.split(" ")[0]

  // Phones: compact (title + progress + three icon chips in one row). Desktop: rows with a chevron, ticked when done.
  return (
    <section
      aria-labelledby="welcome-h"
      className="relative animate-enter overflow-hidden rounded-[24px] border border-line bg-surface p-4 md:p-5"
    >
      <button
        type="button"
        onClick={() => dismiss(me.id)}
        aria-label={t({ en: "Dismiss", km: "បិទ" })}
        className="absolute top-2.5 right-2.5 flex size-8 press items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-subtle focus-visible:shadow-focus md:top-3 md:right-3"
      >
        <X className="size-4" />
      </button>
      <h2 id="welcome-h" lang={locale} className="flex items-baseline gap-2 pr-10 text-title-s md:text-title-l">
        <span className="truncate">
          {t({ en: `Welcome to Zolie, ${firstName}`, km: `សូមស្វាគមន៍មកកាន់ Zolie ${firstName}` })}
        </span>
        <span className="shrink-0 text-label-s text-faint tabular-nums md:hidden">
          {done}/{steps.length}
        </span>
      </h2>
      <p lang={locale} className="mt-1 hidden text-body-s text-muted-foreground md:block">
        {t({
          en: `${done} of ${steps.length} done — a few steps to make Zolie feel like yours.`,
          km: `បានធ្វើ ${done} ក្នុងចំណោម ${steps.length} — ជំហានពីរបីដើម្បីឱ្យ Zolie ជារបស់អ្នក។`,
        })}
      </p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-subtle md:mt-3" aria-hidden="true">
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-large ease-enter"
          style={{ transform: `scaleX(${done / steps.length})` }}
        />
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 md:mt-4 md:flex md:flex-col md:gap-1">
        {steps.map((s) => (
          <li key={s.id}>
            <Link
              href={s.href}
              aria-disabled={s.done}
              aria-label={`${t(s.label)}${s.done ? ` — ${t({ en: "done", km: "រួចរាល់" })}` : ""}`}
              onClick={(e) => {
                if (s.done) e.preventDefault()
                if (s.id === "invite") {
                  e.preventDefault()
                  if (!s.done) void invite()
                  return
                }
                if (s.href.startsWith("#")) {
                  e.preventDefault()
                  document.getElementById(s.href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
              }}
              className={cn(
                "group flex h-full flex-col items-center gap-1.5 rounded-[16px] bg-subtle px-1.5 py-2.5 text-center transition-colors duration-micro outline-none focus-visible:shadow-focus",
                "md:flex-row md:gap-3 md:bg-transparent md:px-2 md:py-2 md:text-left",
                s.done ? "cursor-default" : "press hover:bg-pressed md:hover:bg-subtle",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-standard md:size-9",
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
                className={cn("text-label-s md:hidden", s.done ? "text-muted-foreground" : "text-foreground")}
              >
                {t(s.short)}
              </span>
              <span
                lang={locale}
                className={cn(
                  "hidden min-w-0 flex-1 text-body-m md:block",
                  s.done ? "text-muted-foreground line-through" : "text-foreground",
                )}
              >
                {t(s.label)}
              </span>
              {!s.done && (
                <ChevronRight
                  className="hidden size-4 shrink-0 text-faint transition-transform duration-micro group-hover:translate-x-0.5 md:block"
                  aria-hidden="true"
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "Suggested for you" — horizontal cards with Follow buttons. Renders nothing on error or when empty. */
export function SuggestedRow({ always = false }: { always?: boolean } = {}) {
  const { me } = useSession()
  const { t, locale } = useLocale()
  const res = useApi(me ? ["users-suggested", 12] : null, () => api.users.suggested(12), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })
  const [status, setStatus] = useState<Record<string, FollowStatus>>({})
  // `always`: empty feeds show suggestions whatever the follow count
  if (!me || (!always && me.followingCount >= LOW_FOLLOW)) return null
  if (res.error) return null
  const items = res.data?.items ?? []
  // Nothing at all until there are people to show: no heading, no empty box, no gap while loading
  if (items.length === 0) return null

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
        {items.map((s, i) => {
          const u = s.user
          const verified = !!u.verified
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
                <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={64} />
                <span className="flex w-full items-center justify-center gap-1">
                  <span className="truncate text-title-s">{u.displayName}</span>
                  {verified && <VerifiedBadge />}
                </span>
                <span lang={locale} className="line-clamp-2 min-h-8 w-full text-caption text-faint">
                  {suggestionReason(s, t)}
                </span>
              </Link>
              <FollowButton
                userId={u.id}
                name={u.displayName}
                status={status[u.id] ?? u.followStatus ?? "none"}
                followsMe={s.reason === "follows_you"}
                size="sm"
                // Lists use the soft tone; the filled button is reserved for profile headers
                tone="soft"
                className="w-full"
                onChange={(st) => {
                  setStatus((m) => ({ ...m, [u.id]: st }))
                }}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
