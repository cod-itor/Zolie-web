"use client"

/**
 * Notifications — REFERENCE IMPLEMENTATION of the data pattern used across the app:
 *   • useCursorList over GET /notifications (cursor paging, infinite scroll via <ListFooter>)
 *   • skeleton that matches the final rows · calm inline error with retry · empty state
 *   • first-load-only stagger (animate-enter + stagger + --i)
 *   • optimistic write with rollback (mark all read → POST /notifications/read {upToId})
 *   • live updates: STOMP /user/queue/notifications writes straight into the SWR cache
 *   • EN / KM copy via useLocale().t, Khmer rendered with lang="km"
 *   • follow requests inline: GET /me/follow-requests + accept / decline (optimistic), then "Follow back"
 *   • tapping an unread row marks it (and everything older — POST /notifications/read {upToId}) read
 */
import { useDeferredValue, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useSWRConfig } from "swr"
import {
  AtSign,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  Flag,
  Heart,
  Lock,
  MessageCircle,
  MessageSquareText,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  UserPlus,
} from "lucide-react"

import { FollowButton } from "@/components/profile/follow-button"
import { AvatarStack } from "@/components/shared/user-avatar"
import { EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { NotificationRowsSkeleton } from "@/components/messages/page-skeletons"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { api } from "@/lib/api"
import { useApi, useCursorList, type CursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type {
  GroupedNotificationResponse,
  NotificationResponse,
  NotificationType,
  UnreadCountResponse,
  UserSummaryResponse,
} from "@/types/api"

/** GET /notifications?grouped=true items (single ones have actorCount 1) */
type Notif = GroupedNotificationResponse

type Decision = "accepted" | "declined"
export interface RowActions {
  /** Called after a tap on the row or one of its links (the dropdown closes itself) */
  navigate?: () => void
  pendingRequests: Set<string>
  decided: Record<string, Decision>
  decide: (u: UserSummaryResponse, accept: boolean) => void
  open: (n: Notif) => void
}

type Filter = { id: string; label: Copy; types?: NotificationType[] }

const FILTERS: Filter[] = [
  { id: "all", label: { en: "All", km: "ទាំងអស់" } },
  { id: "likes", label: { en: "Likes", km: "ចូលចិត្ត" }, types: ["post_like", "reel_like", "comment_like"] },
  { id: "comments", label: { en: "Comments", km: "មតិ" }, types: ["comment", "story_reply", "sticker_response"] },
  { id: "follows", label: { en: "Follows", km: "តាមដាន" }, types: ["follow", "follow_request", "follow_accepted"] },
  { id: "mentions", label: { en: "Mentions", km: "ការលើកឈ្មោះ" }, types: ["mention"] },
  { id: "matches", label: { en: "Sneh", km: "ស្នេហ៍" }, types: ["match", "dating_intro"] },
  { id: "events", label: { en: "Events", km: "ព្រឹត្តិការណ៍" }, types: ["event_reminder", "countdown_ended"] },
]

const BADGE: Partial<Record<NotificationType, { icon: typeof Heart; tone: string }>> = {
  post_like: { icon: Heart, tone: "bg-primary" },
  reel_like: { icon: Heart, tone: "bg-primary" },
  comment_like: { icon: Heart, tone: "bg-primary" },
  comment: { icon: MessageCircle, tone: "bg-primary" },
  story_reply: { icon: MessageCircle, tone: "bg-primary" },
  follow: { icon: UserPlus, tone: "bg-primary" },
  follow_request: { icon: Lock, tone: "bg-primary" },
  follow_accepted: { icon: UserPlus, tone: "bg-primary" },
  mention: { icon: AtSign, tone: "bg-mekong" },
  match: { icon: Sparkles, tone: "bg-pink" },
  dating_intro: { icon: Sparkles, tone: "bg-pink" },
  event_reminder: { icon: Calendar, tone: "bg-sun" },
  countdown_ended: { icon: Calendar, tone: "bg-sun" },
  report_resolved: { icon: Flag, tone: "bg-mekong" },
  moderation_notice: { icon: ShieldAlert, tone: "bg-danger" },
}

/** What the notification says. The API sends only type + actor + target, so the text is built here. */
function describe(n: Notif): Copy {
  const w = whoOf(n)
  switch (n.type) {
    case "follow":
      return { en: `${w.en} started following you.`, km: `${w.km} បានចាប់ផ្តើមតាមដានអ្នក។` }
    case "follow_request":
      return { en: `${w.en} wants to follow you.`, km: `${w.km} ចង់តាមដានអ្នក។` }
    case "follow_accepted":
      return { en: `${w.en} accepted your follow request.`, km: `${w.km} បានទទួលសំណើតាមដានរបស់អ្នក។` }
    case "post_like":
      return { en: `${w.en} reacted to your post.`, km: `${w.km} បានប្រតិកម្មលើការបង្ហោះរបស់អ្នក។` }
    case "reel_like":
      return { en: `${w.en} liked your clip.`, km: `${w.km} ចូលចិត្តក្លីបរបស់អ្នក។` }
    case "comment":
      return { en: `${w.en} commented on your post.`, km: `${w.km} បានបញ្ចេញមតិលើការបង្ហោះរបស់អ្នក។` }
    case "comment_like":
      return { en: `${w.en} liked your comment.`, km: `${w.km} ចូលចិត្តមតិរបស់អ្នក។` }
    case "mention":
      return { en: `${w.en} mentioned you.`, km: `${w.km} បានលើកឈ្មោះអ្នក។` }
    case "match":
      return { en: `You and ${w.en} matched on Sneh.`, km: `អ្នក និង ${w.km} ត្រូវគ្នានៅស្នេហ៍។` }
    case "dating_intro":
      return { en: `${w.en} sent you an intro on Sneh.`, km: `${w.km} បានផ្ញើការណែនាំខ្លួននៅស្នេហ៍។` }
    case "message":
      return { en: `${w.en} sent you a message.`, km: `${w.km} បានផ្ញើសារមកអ្នក។` }
    case "story_reply":
      return { en: `${w.en} replied to your story.`, km: `${w.km} បានឆ្លើយតបរឿងរបស់អ្នក។` }
    case "sticker_response":
      return { en: `${w.en} answered your story sticker.`, km: `${w.km} បានឆ្លើយស្ទីគ័ររបស់អ្នក។` }
    case "countdown_ended":
      return { en: "A countdown you follow has ended.", km: "ការរាប់ថយក្រោយដែលអ្នកតាមដានបានបញ្ចប់។" }
    case "event_reminder":
      return { en: "An event you’re going to starts soon.", km: "ព្រឹត្តិការណ៍ដែលអ្នកនឹងទៅ ជិតចាប់ផ្តើមហើយ។" }
    case "report_resolved":
      return { en: "We reviewed your report. Thanks for keeping Zolie safe.", km: "យើងបានពិនិត្យរបាយការណ៍របស់អ្នក។ អរគុណ។" }
    case "moderation_notice":
      return {
        en: "We removed something you posted. Tap to see why.",
        km: "យើងបានដកអ្វីមួយដែលអ្នកបានបង្ហោះ។ ចុចដើម្បីមើលមូលហេតុ។",
      }
  }
}

/** Where tapping the row goes. */
function hrefFor(n: Notif): string {
  const id = n.targetId
  switch (n.targetType) {
    case "post":
      return id ? `/post/${id}` : "/home"
    case "reel":
      return id ? `/clips?id=${id}` : "/clips"
    case "event":
      return id ? `/events/${id}` : "/events"
    case "conversation":
      return id ? `/messages/${id}` : "/messages"
    case "match":
      return "/sneh/matches"
    case "story":
    case "story_sticker":
      return n.actor ? `/stories/${n.actor.username}` : "/home"
    case "report":
      return "/settings/help"
    default:
      return n.actor ? `/u/${n.actor.username}` : "/notifications"
  }
}

const fetchPage = (cursor: string | null) => api.notifications.listGrouped({ cursor, limit: 30 })

/** Types the server groups (same target within 24 h): likes, reactions, comments */
const GROUPABLE: NotificationType[] = ["post_like", "reel_like", "comment", "comment_like"]
const DAY_MS = 86_400_000

/** A live push (single notification) joins its group, or becomes a new item at the top */
export function mergePush(items: Notif[], n: NotificationResponse): Notif[] {
  if (items.some((x) => x.id === n.id)) return items
  const single: Notif = { ...n, actors: n.actor ? [n.actor] : [], actorCount: n.actor ? 1 : 0 }
  if (!GROUPABLE.includes(n.type) || !n.targetId) return [single, ...items]
  const i = items.findIndex(
    (x) => x.type === n.type && x.targetId === n.targetId && Date.parse(n.createdAt) - Date.parse(x.createdAt) < DAY_MS,
  )
  if (i === -1) return [single, ...items]
  const g = items[i]
  const known = !!n.actor && g.actors.some((a) => a.id === n.actor!.id)
  const merged: Notif = {
    ...g,
    id: n.id, // newest notification id: what POST /notifications/read {upToId} needs
    actor: n.actor ?? g.actor,
    actors: n.actor ? [n.actor, ...g.actors.filter((a) => a.id !== n.actor!.id)].slice(0, 3) : g.actors,
    actorCount: known ? g.actorCount : g.actorCount + 1,
    read: false,
    createdAt: n.createdAt,
  }
  return [merged, ...items.filter((_, j) => j !== i)]
}

/** "Dara", "Dara and Sokha", "Dara and 3 others" */
function whoOf(n: Notif): Copy {
  const first = n.actor?.displayName ?? n.actors[0]?.displayName ?? "Someone"
  const count = Math.max(n.actorCount, n.actors.length, 1)
  if (count === 1) return { en: first, km: first }
  if (count === 2 && n.actors[1]) {
    return { en: `${first} and ${n.actors[1].displayName}`, km: `${first} និង ${n.actors[1].displayName}` }
  }
  return {
    en: `${first} and ${count - 1} ${count - 1 === 1 ? "other" : "others"}`,
    km: `${first} និងអ្នកផ្សេង ${count - 1} នាក់`,
  }
}
/** Same key + fetcher everywhere (view + phone header), so both read one SWR cache. */
export const useNotificationList = () => useCursorList(keys.notifications, fetchPage)

/** Mark all read: POST /notifications/read {upToId: newest} — optimistic, with rollback. */
export function useMarkAllRead(list: CursorList<Notif>) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const unread = list.items.filter((n) => !n.read)
  async function markAllRead() {
    const newest = list.items[0]
    if (!newest) return
    const before = new Set(unread.map((n) => n.id))
    await optimistic({
      apply: () => {
        list.update((items) => items.map((n) => ({ ...n, read: true })))
        void mutate<UnreadCountResponse>(keys.unreadNotifications, { unreadCount: 0 }, { revalidate: false })
      },
      rollback: () => {
        list.update((items) => items.map((n) => (before.has(n.id) ? { ...n, read: false } : n)))
        void mutate(keys.unreadNotifications)
      },
      request: () => api.notifications.markRead(newest.id),
      failMessage: t({ en: "Couldn’t mark as read", km: "មិនអាចសម្គាល់ថាបានអានទេ" }),
      locale,
    })
  }
  return { markAllRead, hasUnread: unread.length > 0 }
}

/** Phone header (MobileHeader actions): icon "mark all read" with a tooltip + settings. */
export function NotificationsHeaderActions() {
  const { t } = useLocale()
  const list = useNotificationList()
  const { markAllRead, hasUnread } = useMarkAllRead(list)
  const label = t({ en: "Mark all read", km: "សម្គាល់ថាបានអានទាំងអស់" })
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="press"
            aria-label={label}
            disabled={!hasUnread}
            onClick={markAllRead}
          >
            <CheckCheck />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <Button variant="ghost" size="icon" aria-label={t({ en: "Notification settings", km: "ការកំណត់ការជូនដំណឹង" })} asChild>
        <Link href="/settings/notifications">
          <Settings />
        </Link>
      </Button>
    </>
  )
}

export function NotificationsTitle() {
  const { t, locale } = useLocale()
  return <span lang={locale}>{t({ en: "Notifications", km: "ការជូនដំណឹង" })}</span>
}

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Ids that arrived live this session (they slide in instead of just appearing) */
const livePushed = new Set<string>()

/**
 * Everything a notification row can do, shared by the page and the bell dropdown:
 * live STOMP pushes into the shared list, follow-request accept / decline (optimistic),
 * and "tap marks read" (POST /notifications/read {upToId}).
 */
export function useNotificationActions(list: CursorList<Notif>, onNavigate?: () => void) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()

  // Live: a pushed notification goes to the top and the badge count is set from the server's number
  useRealtime("notifications", ({ notification, unreadCount }) => {
    livePushed.add(notification.id)
    list.update((items) => mergePush(items, notification))
    void mutate<UnreadCountResponse>(keys.unreadNotifications, { unreadCount }, { revalidate: false })
  })

  // Follow requests (same key + fetcher as D's privacy settings)
  const requests = useCursorList(keys.followRequests, (cursor) => api.me.followRequests({ cursor, limit: 20 }))
  const [decided, setDecided] = useState<Record<string, Decision>>({})
  const pendingRequests = useMemo(() => new Set(requests.items.map((u) => u.id)), [requests.items])

  async function decide(u: UserSummaryResponse, accept: boolean) {
    await optimistic({
      apply: () => {
        setDecided((d) => ({ ...d, [u.id]: accept ? "accepted" : "declined" }))
        requests.update((items) => items.filter((x) => x.id !== u.id))
      },
      rollback: () => {
        setDecided((d) => {
          const next = { ...d }
          delete next[u.id]
          return next
        })
        void requests.refresh()
      },
      request: () => (accept ? api.me.acceptFollowRequest(u.id) : api.me.declineFollowRequest(u.id)),
      // Their profile now says followsMe — refresh it so "Follow back" is right
      onSuccess: () => void mutate(keys.profile(u.username)),
      failMessage: accept
        ? t({ en: "Couldn’t accept the request", km: "មិនអាចទទួលសំណើបានទេ" })
        : t({ en: "Couldn’t delete the request", km: "មិនអាចលុបសំណើបានទេ" }),
      locale,
    })
  }

  /** Tap on an unread row: POST /notifications/read {upToId} marks it and everything older. */
  function open(n: Notif) {
    if (n.read) return
    const upTo = Date.parse(n.createdAt)
    const ids = new Set(list.items.filter((x) => !x.read && Date.parse(x.createdAt) <= upTo).map((x) => x.id))
    void optimistic({
      apply: () => {
        list.update((items) => items.map((x) => (ids.has(x.id) ? { ...x, read: true } : x)))
        void mutate<UnreadCountResponse>(
          keys.unreadNotifications,
          (c) => ({ unreadCount: Math.max(0, (c?.unreadCount ?? ids.size) - ids.size) }),
          { revalidate: false },
        )
      },
      rollback: () => {
        list.update((items) => items.map((x) => (ids.has(x.id) ? { ...x, read: false } : x)))
        void mutate(keys.unreadNotifications)
      },
      request: () => api.notifications.markRead(n.id),
      onSuccess: () => void mutate(keys.unreadNotifications),
    })
  }

  const actions: RowActions = { pendingRequests, decided, decide, open, navigate: onNavigate }
  return { actions, requests, decided, decide }
}

export function NotificationsView() {
  const { t } = useLocale()
  const [filter, setFilter] = useState("all")
  const list = useNotificationList()
  const { markAllRead, hasUnread } = useMarkAllRead(list)
  // Only the first page staggers in; later pages and live pushes just appear
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)

  const { actions, requests, decided, decide } = useNotificationActions(list)

  // The tab moves on the click; the filtered list renders in a deferred (non-blocking) pass
  const shownFilter = useDeferredValue(filter)
  const types = FILTERS.find((f) => f.id === shownFilter)?.types
  const visible = useMemo(() => list.items.filter((n) => !types || types.includes(n.type)), [list.items, types])
  const today = visible.filter((n) => new Date(n.createdAt).getTime() >= startOfToday())
  const earlier = visible.filter((n) => new Date(n.createdAt).getTime() < startOfToday())

  return (
    <>
      {/* Phones: title + actions live in the page's MobileHeader */}
      <div className="hidden items-center justify-between gap-3 md:flex">
        <h1 className="text-h1">{t({ en: "Notifications", km: "ការជូនដំណឹង" })}</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" className="press" disabled={!hasUnread} onClick={markAllRead}>
            <Check /> {t({ en: "Mark all read", km: "សម្គាល់ថាបានអានទាំងអស់" })}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t({ en: "Notification settings", km: "ការកំណត់ការជូនដំណឹង" })}
            asChild
          >
            <Link href="/settings/notifications">
              <Settings />
            </Link>
          </Button>
        </div>
      </div>

      {/* Filters return with the first notification (design audit §5) */}
      {list.items.length > 0 && <FilterTabs value={filter} onChange={setFilter} />}

      {(shownFilter === "all" || shownFilter === "follows") && (
        <FollowRequests list={requests} decided={decided} decide={decide} />
      )}

      {list.isLoading ? (
        <NotificationRowsSkeleton />
      ) : list.error && list.items.length === 0 ? (
        <InlineError className="mt-5" error={list.error} onRetry={() => void list.refresh()} />
      ) : visible.length === 0 ? (
        <div className="mt-5 animate-fade-in rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<Bell />}
            title={t({ en: "No notifications yet", km: "មិនទាន់មានការជូនដំណឹង" })}
            description={t({
              en: "When people react, comment or follow you, you’ll see it here.",
              km: "ពេលមានគេប្រតិកម្ម បញ្ចេញមតិ ឬតាមដានអ្នក អ្នកនឹងឃើញវានៅទីនេះ។",
            })}
            action={
              list.items.length === 0 ? (
                <Button asChild className="press max-md:h-11">
                  <Link href="/search">
                    <Search /> {t({ en: "Find people to follow", km: "ស្វែងរកមនុស្សដើម្បីតាមដាន" })}
                  </Link>
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          {today.length > 0 && (
            <Group
              title={t({ en: "Today", km: "ថ្ងៃនេះ" })}
              items={today}
              offset={0}
              firstLoad={firstLoad}
              actions={actions}
            />
          )}
          {earlier.length > 0 && (
            <Group
              title={t({ en: "Earlier", km: "មុននេះ" })}
              items={earlier}
              offset={today.length}
              firstLoad={firstLoad}
              actions={actions}
            />
          )}
          <ListFooter list={list} skeleton={<NotificationRowsSkeleton count={1} />} />
        </>
      )}
    </>
  )
}

function FilterTabs({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t, locale } = useLocale()
  return (
    <div className="-mx-4 scrollbar-none overflow-x-auto [mask-image:linear-gradient(to_right,black_88%,transparent)] px-4 pr-10 md:mt-5 lg:[mask-image:none]">
      <SegmentedTabs
        ariaLabel={t({ en: "Filter", km: "តម្រង" })}
        value={value}
        onChange={onChange}
        items={FILTERS.map((f) => ({ id: f.id, label: t(f.label), lang: locale }))}
      />
    </div>
  )
}

function Group({
  title,
  items,
  offset,
  firstLoad,
  actions,
}: {
  title: string
  items: Notif[]
  offset: number
  firstLoad: boolean
  actions: RowActions
}) {
  const { locale } = useLocale()
  return (
    <section aria-label={title} className="mt-5 rounded-[24px] border border-line bg-surface p-2">
      <h2
        lang={locale}
        className={cn("px-3 pt-3 pb-2 text-overline text-muted-foreground", locale === "en" && "uppercase")}
      >
        {title}
      </h2>
      <ul className="flex flex-col gap-1">
        {items.map((n, i) => (
          <NotificationRow key={n.id} n={n} style={staggerStyle(offset + i, firstLoad)} actions={actions} />
        ))}
      </ul>
    </section>
  )
}

export function NotificationRow({
  n,
  style,
  actions,
  compact,
}: {
  n: Notif
  style?: React.CSSProperties
  actions: RowActions
  /** Dropdown layout: smaller avatar and text */
  compact?: boolean
}) {
  const { t, locale } = useLocale()
  const actor = n.actor
  const decision = actor ? actions.decided[actor.id] : undefined
  const showRequest = n.type === "follow_request" && !!actor && !decision && actions.pendingRequests.has(actor.id)
  const showFollowBack = !!actor && (n.type === "follow" || (n.type === "follow_request" && decision === "accepted"))
  const badge = BADGE[n.type]
  const text = t(describe(n))
  return (
    <li
      style={style}
      className={cn(
        "relative flex items-center gap-3 rounded-[18px] transition-colors duration-standard",
        compact ? "px-2.5 py-2.5" : "px-3 py-3",
        style && "animate-enter stagger",
        !style && livePushed.has(n.id) && "animate-enter",
        !n.read && "bg-brand-soft/70",
      )}
    >
      <Link
        href={hrefFor(n)}
        onClick={() => {
          actions.open(n)
          actions.navigate?.()
        }}
        className="absolute inset-0 rounded-[18px] outline-none hover:bg-hover/60 focus-visible:shadow-focus"
        aria-label={text}
      />
      <span className="relative shrink-0">
        {n.actorCount > 1 && n.actors.length > 1 ? (
          // Grouped: two stacked faces in the same box as a single avatar
          <span className="relative block" style={{ width: compact ? 40 : 48, height: compact ? 40 : 48 }}>
            <UserAvatar
              src={n.actors[1].avatarUrl}
              name={n.actors[1].displayName}
              alt=""
              size={compact ? 28 : 34}
              className="absolute top-0 right-0"
            />
            <UserAvatar
              src={n.actors[0].avatarUrl}
              name={n.actors[0].displayName}
              alt=""
              size={compact ? 28 : 34}
              className="absolute bottom-0 left-0 rounded-full ring-2 ring-surface"
            />
          </span>
        ) : (
          <UserAvatar src={n.actor?.avatarUrl} name={n.actor?.displayName} alt="" size={compact ? 40 : 48} />
        )}
        {badge && (
          <span
            className={cn(
              "absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface text-white",
              badge.tone,
            )}
          >
            <badge.icon className="size-2.5" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span lang={locale} className={cn("block text-muted-foreground", compact ? "text-body-s" : "text-body-m")}>
          {text}
        </span>
        <span className="block text-caption text-faint">
          <RelativeTime iso={n.createdAt} long />
        </span>
      </span>
      <span className="relative z-10 flex shrink-0 items-center gap-2">
        {(n.type === "match" || n.type === "message") && n.targetType === "conversation" && n.targetId && (
          <Button size="sm" variant="ghost" className="text-brand-text" asChild>
            <Link href={`/messages/${n.targetId}`} onClick={actions.navigate}>
              <MessageSquareText /> {t({ en: "Say hi", km: "និយាយសួស្តី" })}
            </Link>
          </Button>
        )}
        {showRequest && (
          <>
            <Button size="sm" className="press" onClick={() => actions.decide(actor!, true)}>
              {t({ en: "Confirm", km: "បញ្ជាក់" })}
            </Button>
            <Button size="sm" variant="outline" className="press" onClick={() => actions.decide(actor!, false)}>
              {t({ en: "Delete", km: "លុប" })}
            </Button>
          </>
        )}
        {decision === "declined" && n.type === "follow_request" && (
          <span className="animate-fade-in text-caption text-faint">
            {t({ en: "Request removed", km: "បានលុបសំណើ" })}
          </span>
        )}
        {showFollowBack && <FollowBack user={actor!} />}
        {!showRequest && !showFollowBack && <TargetThumb n={n} />}
        {/* Keeps its space when read (fades + shrinks) so marking read never shifts the row */}
        <span
          className={cn(
            "size-2 rounded-full bg-primary transition-[opacity,transform] duration-standard",
            n.read ? "scale-50 opacity-0" : "scale-100 opacity-100",
          )}
          aria-label={n.read ? undefined : t({ en: "Unread", km: "មិនទាន់អាន" })}
          aria-hidden={n.read}
        />
      </span>
    </li>
  )
}

/** "Follow back" for someone who follows me — reads their profile (shared keys.profile cache) for my follow status. */
function FollowBack({ user }: { user: UserSummaryResponse }) {
  const { mutate } = useSWRConfig()
  const { data } = useApi(keys.profile(user.username), () => api.users.profile(user.username))
  if (data && (data.isMe || data.isBlockedByMe)) return null
  const status = data?.followStatus ?? "none"
  return (
    <FollowButton
      // remount when the real status arrives (FollowButton keeps its own optimistic state)
      key={status}
      userId={user.id}
      name={user.displayName}
      status={status}
      followsMe={data?.followsMe ?? true}
      size="sm"
      onChange={(followStatus) =>
        data && void mutate(keys.profile(user.username), { ...data, followStatus }, { revalidate: false })
      }
    />
  )
}

/** Pending follow requests, folded into one row that opens with a height animation. */
function FollowRequests({
  list,
  decided,
  decide,
}: {
  list: CursorList<UserSummaryResponse>
  decided: Record<string, Decision>
  decide: (u: UserSummaryResponse, accept: boolean) => void
}) {
  const { t } = useLocale()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const items = list.items
  if (list.isLoading || items.length === 0) return null
  const count = `${items.length}${list.hasMore ? "+" : ""}`
  return (
    <section className="mt-5 animate-enter rounded-[22px] border border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-[22px] p-4 text-left outline-none hover:bg-hover focus-visible:shadow-focus"
      >
        <AvatarStack
          srcs={items.slice(0, 3).map((u) => u.avatarUrl)}
          names={items.slice(0, 3).map((u) => u.displayName)}
          size={32}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-title-s">
            {t({ en: `Follow requests · ${count}`, km: `សំណើតាមដាន · ${count}` })}
          </span>
          <span className="block truncate text-caption text-faint">
            {items[0].displayName}
            {items.length > 1 ? t({ en: ` and ${items.length - 1} more`, km: ` និង ${items.length - 1} ទៀត` }) : ""}
          </span>
        </span>
        <ChevronDown
          className={cn("size-5 text-muted-foreground transition-transform duration-standard", open && "rotate-180")}
        />
      </button>
      <div className="collapsible" data-collapsed={!open}>
        <div className="min-h-0 overflow-hidden">
          <ul className="flex flex-col gap-1 px-2 pb-2">
            {items.map((u) => (
              <li key={u.id} className="flex items-center gap-3 rounded-[16px] px-2 py-2">
                <button
                  type="button"
                  onClick={() => router.push(`/u/${u.username}`)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] text-left outline-none focus-visible:shadow-focus"
                >
                  <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
                  <span className="min-w-0">
                    <span className="block truncate text-title-s">{u.displayName}</span>
                    <span className="block truncate text-caption text-faint">@{u.username}</span>
                  </span>
                </button>
                {decided[u.id] ? null : (
                  <>
                    <Button size="sm" className="press" onClick={() => decide(u, true)}>
                      {t({ en: "Confirm", km: "បញ្ជាក់" })}
                    </Button>
                    <Button size="sm" variant="outline" className="press" onClick={() => decide(u, false)}>
                      {t({ en: "Delete", km: "លុប" })}
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
          {open && <ListFooter list={list} />}
        </div>
      </div>
    </section>
  )
}

/** Small preview of the post / clip a notification is about (shared keys.post / keys.reel cache). */
function TargetThumb({ n }: { n: Notif }) {
  const postId = n.targetType === "post" ? n.targetId : null
  const reelId = n.targetType === "reel" ? n.targetId : null
  const post = useApi(postId ? keys.post(postId) : null, () => api.posts.get(postId!))
  const reel = useApi(reelId ? keys.reel(reelId) : null, () => api.reels.get(reelId!))
  const src = post.data?.media.find((m) => m.kind === "image")?.url ?? reel.data?.thumbnailUrl ?? null
  if (!src) return null
  return (
    <span className="relative size-11 shrink-0 animate-fade-in overflow-hidden rounded-[10px] bg-subtle">
      <RemoteImage src={src} alt="" fill sizes="88px" className="object-cover" />
    </span>
  )
}
