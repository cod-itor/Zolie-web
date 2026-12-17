"use client"

/**
 * Profile (Figma: Profile · Own / Someone else / Private).
 *
 * Data (all client-side SWR, parallel where possible):
 *   GET /users/{username}            keys.profile(username)   — header, canView, followStatus, isBlockedByMe…
 *   then, by profile.id (needs the id → one dependent step, all in parallel with each other):
 *   GET /users/{id}/posts/pinned     + GET /users/{id}/posts (cursor)   — Posts tab
 *   GET /users/{id}/reels (cursor)                                     — Clips tab
 *   GET /users/{id}/stories                                            — story ring on the avatar
 *   GET /me/saved?type=post|reel (own)                                 — Saved tab
 *   GET /me/collections (own)                                          — Collections tab (collections.tsx)
 */
import { useState, ViewTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import {
  Ban,
  Calendar,
  ChartNoAxesColumn,
  Ellipsis,
  Flag,
  Link as LinkIcon,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquareText,
  Pencil,
  Send,
  Settings,
  UserMinus,
  UserRoundX,
} from "lucide-react"

import { ShareDialog } from "@/components/feed/share-dialog"
import { useAuthGate } from "@/components/guest/auth-gate"
import { MobileHeader } from "@/components/layout/mobile-header"
import { ReportDialog } from "@/components/report/report-flow"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
import { AvatarStack, UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage, hasCode } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { fullNumber, monthYear } from "@/lib/format"
import { useMaybeMe, useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ConversationResponse, ProfileResponse } from "@/types/api"

import { CollectionsGrid } from "./collections"
import { FollowButton } from "./follow-button"
import { GridSkeleton, PostTile, ReelTile } from "./profile-grid"
import { accountKeys, firstName, mergePinned, mutualLine, placeName, websiteHref, websiteLabel } from "./profile-utils"
import { SavedGrid } from "./saved-grid"

export type ProfileTab = "posts" | "clips" | "saved" | "collections"

export function ProfileView({ username, tab }: { username: string; tab: ProfileTab }) {
  const { t } = useLocale()
  const { data: profile, error, isLoading, mutate } = useApi(keys.profile(username), () => api.users.profile(username))

  const header = (
    <MobileHeader
      title={profile?.username ?? username}
      backHref="/home"
      actions={profile && <ProfileMenu profile={profile} onChanged={() => void mutate()} compact />}
    />
  )

  if (isLoading && !profile) {
    return (
      <>
        {header}
        <ProfileSkeleton />
      </>
    )
  }

  if (!profile) {
    return (
      <>
        {header}
        <main className="mx-auto max-w-[834px] px-4 pt-6 md:px-0">
          {hasCode(error, "NOT_FOUND") ? (
            <div className="animate-fade-in rounded-[28px] border border-line bg-surface">
              <EmptyState
                icon={<UserRoundX />}
                title={t({ en: "This account isn’t available", km: "គណនីនេះមិនមានទេ" })}
                description={t({
                  en: "The link may be broken, or the account may have been removed.",
                  km: "តំណអាចខូច ឬគណនីអាចត្រូវបានលុប។",
                })}
                action={
                  <Button asChild className="press">
                    <Link href="/search">{t({ en: "Search people", km: "ស្វែងរកមនុស្ស" })}</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <InlineError error={error} onRetry={() => void mutate()} />
          )}
        </main>
      </>
    )
  }

  const ownOnly = tab === "saved" || tab === "collections"
  return (
    <>
      {header}
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-6">
        <ProfileHeader profile={profile} tab={tab} onChanged={() => void mutate()} />
        {profile.isBlockedByMe ? (
          <BlockedNotice profile={profile} onChanged={() => void mutate()} />
        ) : !profile.canView ? (
          <PrivateNotice profile={profile} />
        ) : ownOnly && !profile.isMe ? (
          <PostsTab userId={profile.id} />
        ) : tab === "posts" ? (
          <PostsTab userId={profile.id} isMe={profile.isMe} />
        ) : tab === "clips" ? (
          <ClipsTab userId={profile.id} isMe={profile.isMe} />
        ) : tab === "saved" ? (
          <SavedGrid />
        ) : (
          <CollectionsGrid username={profile.username} />
        )}
      </main>
    </>
  )
}

// ── Header ────────────────────────────────────────────────────────

export function ProfileHeader({
  profile,
  tab,
  onChanged,
}: {
  profile: ProfileResponse
  tab: ProfileTab
  onChanged: () => void
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const base = `/u/${profile.username}`
  const visible = profile.canView && !profile.isBlockedByMe
  // Stories and follower lists need an account; guests only get the public profile, posts and clips
  const signedIn = !!useMaybeMe()
  const stories = useApi(visible && signedIn ? keys.userStories(profile.id) : null, () => api.users.stories(profile.id))
  const hasStories = (stories.data?.length ?? 0) > 0
  const ring = hasStories ? (stories.data!.every((s) => s.seen) ? "seen" : "story") : "none"
  const mutual = mutualLine(profile)
  const site = websiteHref(profile.websiteUrl)

  const tabs: { id: ProfileTab; label: string; href: string; own?: boolean }[] = [
    { id: "posts", label: t({ en: "Posts", km: "ការបង្ហោះ" }), href: base },
    { id: "clips", label: t({ en: "Clips", km: "ក្លីប" }), href: `${base}/clips` },
    { id: "saved", label: t({ en: "Saved", km: "បានរក្សាទុក" }), href: `${base}/saved`, own: true },
    { id: "collections", label: t({ en: "Collections", km: "បណ្តុំ" }), href: `${base}/collections`, own: true },
  ]

  const avatar = (
    <ViewTransition name={`avatar-${profile.id}`} share="morph" default="none">
      <UserAvatar
        src={profile.avatarUrl}
        alt={t({ en: `${profile.displayName}’s photo`, km: `រូបរបស់ ${profile.displayName}` })}
        size={128}
        ring={ring}
        online={!profile.isMe && profile.isOnline}
        priority
        className="border-4 border-background bg-background max-md:!size-24"
      />
    </ViewTransition>
  )

  return (
    <>
      <div className="relative aspect-[3/1] animate-fade-in overflow-hidden rounded-[24px] bg-sunrise md:aspect-[834/240] md:rounded-[28px]">
        {profile.coverUrl && (
          <RemoteImage
            src={profile.coverUrl}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 834px, 100vw"
            className="object-cover"
            onExpired={() => void mutate(keys.profile(profile.username))}
          />
        )}
        {profile.isMe && (
          <Button variant="glass" size="sm" className="absolute right-3 bottom-3 press bg-black/45" asChild>
            <Link href="/settings/profile">
              <Pencil /> {t({ en: "Edit cover", km: "កែក្របខាងលើ" })}
            </Link>
          </Button>
        )}
      </div>

      <div className="relative px-1 md:px-6">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div className="-mt-14 md:-mt-16">
            {hasStories ? (
              <Link
                href={`/stories/${profile.username}`}
                aria-label={t({ en: "View story", km: "មើលរឿង" })}
                className="block rounded-full outline-none focus-visible:shadow-focus"
              >
                {avatar}
              </Link>
            ) : (
              avatar
            )}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="flex items-center gap-2 text-h2 break-words md:text-[36px] md:leading-[44px] md:font-bold md:tracking-[-0.015em]">
              <span className="min-w-0">{profile.displayName}</span>
              {profile.isPrivate && (
                <Lock
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-label={t({ en: "Private account", km: "គណនីឯកជន" })}
                />
              )}
            </h1>
            {profile.khmerName && (
              <p lang="km" className="font-khmer text-km-title text-muted-foreground">
                {profile.khmerName}
              </p>
            )}
          </div>
          <div className="hidden items-center gap-2 pb-2 md:flex">
            <ProfileActions profile={profile} onChanged={onChanged} />
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-body-s text-muted-foreground">
          <li className="flex items-center gap-2 text-title-s text-foreground">
            @{profile.username}
            {!profile.isMe && profile.followsMe && (
              <span className="animate-fade-in rounded-full bg-subtle px-2 py-0.5 text-label-s text-muted-foreground">
                {t({ en: "Follows you", km: "តាមដានអ្នក" })}
              </span>
            )}
          </li>
          {profile.city && (
            <li className="flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" /> {profile.city}
            </li>
          )}
          <li className="flex items-center gap-1" lang={locale}>
            <Calendar className="size-3.5" aria-hidden="true" /> {t({ en: "Joined", km: "ចូលរួម" })}{" "}
            {monthYear(profile.joinedAt, locale)}
          </li>
          {site && visible && (
            <li className="flex min-w-0 items-center gap-1">
              <LinkIcon className="size-3.5 shrink-0" aria-hidden="true" />
              <a
                href={site}
                target="_blank"
                rel="noreferrer nofollow ugc"
                className="truncate text-brand-text hover:underline"
              >
                {websiteLabel(profile.websiteUrl!)}
              </a>
            </li>
          )}
        </ul>
        {visible && profile.bio && (
          <p className="mt-3 max-w-[560px] text-body-m whitespace-pre-line text-foreground">{profile.bio}</p>
        )}

        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-body-m" lang={locale}>
          <Stat n={profile.postCount} label={t({ en: profile.postCount === 1 ? "post" : "posts", km: "ការបង្ហោះ" })} />
          <Stat
            n={profile.followerCount}
            label={t({ en: profile.followerCount === 1 ? "follower" : "followers", km: "អ្នកតាមដាន" })}
            href={visible && signedIn ? `${base}/followers` : undefined}
          />
          <Stat
            n={profile.followingCount}
            label={t({ en: "following", km: "កំពុងតាមដាន" })}
            href={visible && signedIn ? `${base}/followers?tab=following` : undefined}
          />
        </dl>

        {!profile.isMe && mutual && (
          <p className="mt-3 flex items-center gap-2 text-caption text-muted-foreground" lang={locale}>
            <AvatarStack srcs={profile.mutualFollowers.slice(0, 3).map((u) => u.avatarUrl)} size={22} />
            {t(mutual)}
          </p>
        )}

        <div className="mt-4 flex gap-2 md:hidden">
          <ProfileActions profile={profile} onChanged={onChanged} mobile />
        </div>

        {visible && profile.favoritePlaces.length > 0 && (
          <section aria-labelledby="places-h" className="mt-6">
            <h2 id="places-h" className="text-title-s">
              {t({ en: "Favourite places", km: "កន្លែងដែលចូលចិត្ត" })}
            </h2>
            <ul className="-mx-4 mt-3 scrollbar-none flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
              {profile.favoritePlaces.map((p) => (
                <li key={p.id} className="shrink-0">
                  <Link
                    href={`/place/${p.id}`}
                    lang={locale}
                    className="flex h-9 press items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-label-m outline-none hover:bg-subtle focus-visible:shadow-focus"
                  >
                    <MapPin className="size-3.5 text-brand-text" aria-hidden="true" /> {placeName(p, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {visible && (
        <nav
          aria-label={t({ en: "Profile sections", km: "ផ្នែកប្រវត្តិរូប" })}
          className="mt-6 scrollbar-none flex gap-1 overflow-x-auto border-b border-line"
        >
          {tabs
            .filter((x) => !x.own || profile.isMe)
            .map((x) => (
              <Link
                key={x.id}
                href={x.href}
                scroll={false}
                aria-current={tab === x.id ? "page" : undefined}
                lang={locale}
                className={cn(
                  "relative flex h-11 shrink-0 items-center gap-1.5 px-3 text-title-s transition-colors duration-micro outline-none focus-visible:shadow-focus",
                  tab === x.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {x.label}
                {tab === x.id && (
                  // The indicator morphs between tabs (each tab is its own route) — transform only
                  <ViewTransition name="profile-tab-indicator" share="morph" default="none">
                    <span aria-hidden="true" className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />
                  </ViewTransition>
                )}
              </Link>
            ))}
        </nav>
      )}
    </>
  )
}

function Stat({ n, label, href }: { n: number; label: string; href?: string }) {
  const body = (
    <>
      <strong className="font-bold tabular-nums">{fullNumber(n)}</strong>{" "}
      <span className="text-muted-foreground">{label}</span>
    </>
  )
  return (
    <div className="flex gap-1.5">
      <dt className="sr-only">{label}</dt>
      <dd>
        {href ? (
          <Link href={href} className="rounded-sm outline-none hover:underline focus-visible:shadow-focus">
            {body}
          </Link>
        ) : (
          body
        )}
      </dd>
    </div>
  )
}

// ── Actions ───────────────────────────────────────────────────────

function ProfileActions({
  profile,
  mobile,
  onChanged,
}: {
  profile: ProfileResponse
  mobile?: boolean
  onChanged: () => void
}) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [opening, setOpening] = useState(false)
  const gate = useAuthGate()

  if (profile.isMe)
    return (
      <>
        <Button variant="secondary" asChild className={cn("press", mobile && "flex-1")}>
          <Link href="/settings/profile">
            <Pencil /> {t({ en: "Edit profile", km: "កែប្រវត្តិរូប" })}
          </Link>
        </Button>
        <Button variant="outline" asChild className={cn("press", mobile && "flex-1")}>
          <Link href="/insights">
            <ChartNoAxesColumn /> {t({ en: "Insights", km: "ស្ថិតិ" })}
          </Link>
        </Button>
        <ShareDialog url={`/u/${profile.username}`} title={profile.displayName}>
          <Button
            variant="ghost"
            size="icon"
            className="press"
            aria-label={t({ en: "Share profile", km: "ចែករំលែកប្រវត្តិរូប" })}
          >
            <Send />
          </Button>
        </ShareDialog>
        <span className="max-md:hidden">
          <OwnMenu />
        </span>
      </>
    )

  async function message() {
    if (gate({ action: "message", name: firstName(profile.displayName) })) return
    setOpening(true)
    try {
      const conv = await api.conversations.open(profile.id)
      // Seed the chat page's cache so it opens instantly
      void mutate<ConversationResponse>(keys.conversation(conv.id), conv, { revalidate: false })
      router.push(`/messages/${conv.id}`)
    } catch (e) {
      toast.error(t({ en: `Couldn’t message ${firstName(profile.displayName)}`, km: "មិនអាចផ្ញើសារបានទេ" }), {
        description: errorMessage(e, locale),
      })
      setOpening(false)
    }
  }

  if (profile.isBlockedByMe) return <ProfileMenu profile={profile} onChanged={onChanged} />

  return (
    <>
      <FollowButton
        userId={profile.id}
        name={profile.displayName}
        status={profile.followStatus}
        followsMe={profile.followsMe}
        className={cn(mobile && "flex-1")}
      />
      <Button
        variant="outline"
        className={cn("press", mobile && "flex-1")}
        onClick={() => void message()}
        disabled={opening}
      >
        {opening ? <Loader2 className="animate-spin" /> : <MessageSquareText />} {t({ en: "Message", km: "ផ្ញើសារ" })}
      </Button>
      <span className="max-md:hidden">
        <ProfileMenu profile={profile} onChanged={onChanged} />
      </span>
    </>
  )
}

/** ⋯ menu: share / copy link, remove follower, block / unblock, report. */
/** Own profile ⋯ menu: Settings, Log out (the only logout on phones besides the Settings list). */
function OwnMenu({ compact }: { compact?: boolean }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { signOut } = useSession()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="press" aria-label={t({ en: "More options", km: "ជម្រើសបន្ថែម" })}>
          <Ellipsis className={compact ? "size-6" : undefined} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[200px]" lang={locale}>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> {t({ en: "Settings", km: "ការកំណត់" })}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-danger focus:text-danger"
          onSelect={async () => {
            await signOut()
            router.replace("/")
          }}
        >
          <LogOut /> {t({ en: "Log out", km: "ចាកចេញ" })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ProfileMenu({
  profile,
  onChanged,
  compact,
}: {
  profile: ProfileResponse
  onChanged: () => void
  compact?: boolean
}) {
  const { t, locale } = useLocale()
  const [reportOpen, setReportOpen] = useState(false)
  const { mutate } = useSWRConfig()
  const name = firstName(profile.displayName)

  if (profile.isMe) return compact ? <OwnMenu compact /> : null

  const patch = (fn: (p: ProfileResponse) => ProfileResponse) =>
    void mutate<ProfileResponse>(keys.profile(profile.username), (p) => (p ? fn(p) : p), { revalidate: false })

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${profile.username}`)
      toast.success(t({ en: "Link copied", km: "បានចម្លងតំណ" }))
    } catch {
      toast.error(t({ en: "Couldn’t copy the link", km: "មិនអាចចម្លងតំណបានទេ" }))
    }
  }

  async function removeFollower() {
    patch((p) => ({ ...p, followsMe: false }))
    try {
      await api.me.removeFollower(profile.id)
      toast(t({ en: `${name} no longer follows you`, km: `${name} លែងតាមដានអ្នកហើយ` }))
    } catch (e) {
      patch((p) => ({ ...p, followsMe: true }))
      toast.error(errorMessage(e, locale))
    }
  }

  async function toggleBlock() {
    const blocking = !profile.isBlockedByMe
    patch((p) => ({ ...p, isBlockedByMe: blocking, ...(blocking ? { followStatus: "none", followsMe: false } : {}) }))
    try {
      if (blocking) await api.users.block(profile.id)
      else await api.users.unblock(profile.id)
      toast(
        blocking
          ? t({ en: `${name} is blocked`, km: `បានបិទបាំង ${name}` })
          : t({ en: `${name} is unblocked`, km: `បានឈប់បិទបាំង ${name}` }),
      )
      void mutate(accountKeys.blocks)
      onChanged()
    } catch (e) {
      onChanged()
      toast.error(errorMessage(e, locale))
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="press"
            aria-label={t({ en: "More options", km: "ជម្រើសបន្ថែម" })}
          >
            <Ellipsis className={compact ? "size-6" : undefined} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[220px]" lang={locale}>
          <DropdownMenuItem onSelect={() => void copyLink()}>
            <LinkIcon /> {t({ en: "Copy profile link", km: "ចម្លងតំណប្រវត្តិរូប" })}
          </DropdownMenuItem>
          {profile.followsMe && !profile.isBlockedByMe && (
            <DropdownMenuItem onSelect={() => void removeFollower()}>
              <UserMinus /> {t({ en: "Remove follower", km: "ដកអ្នកតាមដានចេញ" })}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void toggleBlock()} className="text-danger focus:text-danger">
            <Ban />{" "}
            {profile.isBlockedByMe
              ? t({ en: `Unblock ${name}`, km: `ឈប់បិទបាំង ${name}` })
              : t({ en: `Block ${name}`, km: `បិទបាំង ${name}` })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setReportOpen(true)} className="text-danger focus:text-danger">
            <Flag /> {t({ en: "Report", km: "រាយការណ៍" })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog
        target={{ type: "user", id: profile.id, label: name }}
        open={reportOpen}
        onOpenChange={(o) => {
          setReportOpen(o)
          if (!o) onChanged()
        }}
      />
    </>
  )
}

// ── Locked states ─────────────────────────────────────────────────

export function PrivateNotice({ profile }: { profile: ProfileResponse }) {
  const { t } = useLocale()
  const first = firstName(profile.displayName)
  return (
    <div className="mt-6 animate-fade-in rounded-[28px] border border-line bg-surface">
      <EmptyState
        icon={<Lock />}
        title={t({ en: "This account is private", km: "គណនីនេះជាឯកជន" })}
        description={
          profile.followStatus === "requested"
            ? t({
                en: `Your request is waiting for ${first} to accept it.`,
                km: `សំណើរបស់អ្នកកំពុងរង់ចាំ ${first} ទទួល។`,
              })
            : t({
                en: `Follow ${first} to see their posts, clips and stories.`,
                km: `តាមដាន ${first} ដើម្បីមើលការបង្ហោះ ក្លីប និងរឿង។`,
              })
        }
        action={
          <FollowButton
            userId={profile.id}
            name={profile.displayName}
            status={profile.followStatus}
            followsMe={profile.followsMe}
          />
        }
      />
    </div>
  )
}

function BlockedNotice({ profile, onChanged }: { profile: ProfileResponse; onChanged: () => void }) {
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  const { mutate } = useSWRConfig()
  const first = firstName(profile.displayName)
  return (
    <div className="mt-6 animate-fade-in rounded-[28px] border border-line bg-surface">
      <EmptyState
        icon={<Ban />}
        title={t({ en: `You blocked ${first}`, km: `អ្នកបានបិទបាំង ${first}` })}
        description={t({
          en: "They can’t see your profile or message you. Unblock to see their posts again.",
          km: "គេមិនអាចមើលប្រវត្តិរូប ឬផ្ញើសារមកអ្នកបានទេ។ ឈប់បិទបាំងដើម្បីមើលការបង្ហោះរបស់គេម្តងទៀត។",
        })}
        action={
          <Button
            variant="outline"
            className="press"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await api.users.unblock(profile.id)
                void mutate(accountKeys.blocks)
                toast(t({ en: `${first} is unblocked`, km: `បានឈប់បិទបាំង ${first}` }))
                onChanged()
              } catch (e) {
                toast.error(errorMessage(e, locale))
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy && <Loader2 className="animate-spin" />} {t({ en: "Unblock", km: "ឈប់បិទបាំង" })}
          </Button>
        }
      />
    </div>
  )
}

// ── Tabs ──────────────────────────────────────────────────────────

function PostsTab({ userId, isMe }: { userId: string; isMe?: boolean }) {
  const { t } = useLocale()
  const pinned = useApi(accountKeys.pinned(userId), () => api.users.pinnedPosts(userId))
  const list = useCursorList(keys.userPosts(userId), (cursor) => api.users.posts(userId, { cursor, limit: 24 }))
  const loading = list.isLoading || (pinned.isLoading && !pinned.data)
  const items = mergePinned(pinned.data ?? [], list.items)
  const firstLoad = useFirstLoad(!loading && items.length > 0)

  if (loading) return <GridSkeleton />
  if (list.error && items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (items.length === 0)
    return (
      <EmptyState
        className="animate-fade-in"
        icon={<Pencil />}
        title={
          isMe
            ? t({ en: "Share your first post", km: "ចែករំលែកការបង្ហោះដំបូង" })
            : t({ en: "No posts yet", km: "មិនទាន់មានការបង្ហោះ" })
        }
        description={
          isMe
            ? t({
                en: "Photos, polls and thoughts you post show up here.",
                km: "រូបថត ការស្ទង់មតិ និងគំនិតរបស់អ្នកនឹងបង្ហាញនៅទីនេះ។",
              })
            : t({ en: "When they post, you’ll see it here.", km: "ពេលគេបង្ហោះ អ្នកនឹងឃើញនៅទីនេះ។" })
        }
        action={
          isMe ? (
            <Button asChild className="press">
              <Link href="/create">{t({ en: "Create a post", km: "បង្កើតការបង្ហោះ" })}</Link>
            </Button>
          ) : undefined
        }
      />
    )
  return (
    <>
      <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3">
        {items.map((p, i) => (
          <PostTile
            key={p.id}
            post={p}
            priority={i < 3}
            style={staggerStyle(i, firstLoad)}
            onExpired={() => {
              void list.refresh()
              void pinned.mutate()
            }}
          />
        ))}
      </ul>
      <ListFooter list={list} />
    </>
  )
}

function ClipsTab({ userId, isMe }: { userId: string; isMe?: boolean }) {
  const { t } = useLocale()
  const list = useCursorList(keys.userReels(userId), (cursor) => api.users.reels(userId, { cursor, limit: 24 }))
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton tall count={6} />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return (
      <EmptyState
        className="animate-fade-in"
        icon={<Send />}
        title={t({ en: "No clips yet", km: "មិនទាន់មានក្លីប" })}
        description={
          isMe
            ? t({ en: "Short videos you post show up here.", km: "វីដេអូខ្លីៗដែលអ្នកបង្ហោះនឹងបង្ហាញនៅទីនេះ។" })
            : t({ en: "When they post a clip, you’ll see it here.", km: "ពេលគេបង្ហោះក្លីប អ្នកនឹងឃើញនៅទីនេះ។" })
        }
        action={
          isMe ? (
            <Button asChild className="press">
              <Link href="/clips/upload">{t({ en: "Upload a clip", km: "ផ្ទុកក្លីបឡើង" })}</Link>
            </Button>
          ) : undefined
        }
      />
    )
  return (
    <>
      <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3">
        {list.items.map((r, i) => (
          <ReelTile
            key={r.id}
            reel={r}
            priority={i < 3}
            style={staggerStyle(i, firstLoad)}
            onExpired={() => void list.refresh()}
          />
        ))}
      </ul>
      <ListFooter list={list} />
    </>
  )
}

function ProfileSkeleton() {
  return (
    <main className="mx-auto max-w-[834px] px-4 pt-2 md:px-0 md:pt-6" aria-busy="true">
      <Skeleton className="aspect-[3/1] w-full rounded-[24px] md:aspect-[834/240] md:rounded-[28px]" />
      <div className="mt-4 flex items-end gap-5 px-1 md:px-6">
        <Skeleton className="-mt-14 size-24 rounded-full border-4 border-background md:-mt-16 md:size-32" />
        <div className="flex flex-1 flex-col gap-2 pb-1">
          <Skeleton className="h-8 w-48 rounded-full md:h-10 md:w-64" />
          <Skeleton className="h-4 w-32 rounded-full" />
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2 px-1 md:px-6">
        <Skeleton className="h-4 w-3/4 max-w-[420px] rounded-full" />
        <Skeleton className="h-4 w-1/2 max-w-[300px] rounded-full" />
      </div>
      <GridSkeleton count={6} />
    </main>
  )
}
