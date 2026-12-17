"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AtSign,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Heart,
  Lock,
  MessageCircle,
  MessageSquareText,
  Settings,
  Sparkles,
  UserPlus,
} from "lucide-react"
import { toast } from "sonner"

import { CountBadge, EmptyState } from "@/components/shared/bits"
import { RelativeTime } from "@/components/shared/relative-time"
import { AvatarStack, UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { NotificationResponse, NotificationType } from "@/types/api"

const FILTERS: { id: string; label: string; types?: NotificationType[] }[] = [
  { id: "all", label: "All" },
  { id: "likes", label: "Likes", types: ["REACTION"] },
  { id: "comments", label: "Comments", types: ["COMMENT", "STORY_REPLY"] },
  { id: "follows", label: "Follows", types: ["FOLLOW", "FOLLOW_REQUEST"] },
  { id: "mentions", label: "Mentions", types: ["MENTION"] },
  { id: "matches", label: "Matches", types: ["SNEH_MATCH"] },
  { id: "events", label: "Events", types: ["EVENT"] },
]

const BADGE: Partial<Record<NotificationType, { icon: typeof Heart; tone: string }>> = {
  REACTION: { icon: Heart, tone: "bg-primary" },
  COMMENT: { icon: MessageCircle, tone: "bg-primary" },
  FOLLOW: { icon: UserPlus, tone: "bg-primary" },
  FOLLOW_REQUEST: { icon: Lock, tone: "bg-primary" },
  MENTION: { icon: AtSign, tone: "bg-mekong" },
  SNEH_MATCH: { icon: Sparkles, tone: "bg-pink" },
  EVENT: { icon: Calendar, tone: "bg-sun" },
}

function Bold({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold text-foreground">
            {p}
          </strong>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

/** Notifications list (Figma: Notifications · Desktop / Mobile + Loading/Empty/Error). */
export function NotificationsView({ items }: { items: NotificationResponse[] }) {
  const [filter, setFilter] = useState("all")
  const [read, setRead] = useState<Set<string>>(new Set(items.filter((n) => n.read).map((n) => n.id)))
  const types = FILTERS.find((f) => f.id === filter)?.types
  const list = items.filter((n) => !types || types.includes(n.type))
  const today = list.filter((n) => n.createdAt.startsWith("2026-11-15"))
  const week = list.filter((n) => !n.createdAt.startsWith("2026-11-15"))

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="hidden text-h1 md:block">Notifications</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRead(new Set(items.map((n) => n.id)))
              toast.success("All caught up")
            }}
          >
            <Check /> Mark all read
          </Button>
          <Button variant="ghost" size="icon" aria-label="Notification settings" asChild>
            <Link href="/settings/notifications">
              <Settings />
            </Link>
          </Button>
        </div>
      </div>

      <div role="tablist" aria-label="Filter" className="-mx-4 mt-5 scrollbar-none flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "h-9 shrink-0 rounded-full border px-4 text-label-m outline-none focus-visible:shadow-focus",
              filter === f.id
                ? "border-primary bg-primary text-white"
                : "border-line-default bg-surface hover:bg-subtle",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {(filter === "all" || filter === "follows") && (
        <Link
          href="/u/sreypich.k/followers"
          className="mt-5 flex items-center gap-3 rounded-[22px] border border-line bg-surface p-4 outline-none hover:bg-hover focus-visible:shadow-focus"
        >
          <AvatarStack srcs={["/images/avatars/bopha.webp", "/images/avatars/nary.webp"]} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block text-title-s">Follow requests</span>
            <span className="block truncate text-caption text-faint">Bopha Ly + 2 others want to follow you</span>
          </span>
          <CountBadge count={3} />
          <ChevronRight className="size-5 text-muted-foreground" />
        </Link>
      )}

      {list.length === 0 ? (
        <div className="mt-5 rounded-[24px] border border-line bg-surface">
          <EmptyState
            icon={<Bell />}
            title="No notifications yet"
            description="When people react, comment or follow you, you’ll see it here."
          />
        </div>
      ) : (
        <>
          {today.length > 0 && <Group title="Today" items={today} read={read} />}
          {week.length > 0 && <Group title="This week" items={week} read={read} />}
        </>
      )}
    </>
  )
}

function Group({ title, items, read }: { title: string; items: NotificationResponse[]; read: Set<string> }) {
  return (
    <section aria-label={title} className="mt-5 rounded-[24px] border border-line bg-surface p-2">
      <h2 className="px-3 pt-3 pb-2 text-overline text-muted-foreground uppercase">{title}</h2>
      <ul className="flex flex-col gap-1">
        {items.map((n) => (
          <Row key={n.id} n={n} unread={!read.has(n.id)} />
        ))}
      </ul>
    </section>
  )
}

function Row({ n, unread }: { n: NotificationResponse; unread: boolean }) {
  const [done, setDone] = useState<string | null>(null)
  const badge = BADGE[n.type]
  const actor = n.actors[0]
  return (
    <li className={cn("relative flex items-center gap-3 rounded-[18px] px-3 py-3", unread && "bg-brand-soft/70")}>
      <Link
        href={n.href}
        className="absolute inset-0 rounded-[18px] outline-none focus-visible:shadow-focus"
        aria-label={n.text.replace(/\*\*/g, "")}
      />
      <span className="relative shrink-0">
        {n.type === "EVENT" ? (
          <span className="relative block size-12 overflow-hidden rounded-full">
            <Image src={n.targetThumbUrl!} alt="" fill sizes="48px" className="object-cover" />
          </span>
        ) : (
          <UserAvatar src={actor.avatarUrl} alt="" size={48} />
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
        <span className="block text-body-m text-muted-foreground">
          <Bold text={n.text} />
        </span>
        <span className="block text-caption text-faint">
          <RelativeTime iso={n.createdAt} long />
        </span>
      </span>
      <span className="relative z-10 flex shrink-0 items-center gap-2">
        {done ? (
          <span className="text-label-s text-muted-foreground">{done}</span>
        ) : n.type === "FOLLOW" ? (
          <Button size="sm" onClick={() => setDone("Following")}>
            Follow back
          </Button>
        ) : n.type === "FOLLOW_REQUEST" ? (
          <>
            <Button size="sm" onClick={() => setDone("Confirmed")}>
              Confirm
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDone("Removed")}>
              Delete
            </Button>
          </>
        ) : n.type === "SNEH_MATCH" ? (
          <Button size="sm" variant="ghost" className="text-brand-text" asChild>
            <Link href="/messages/c_sophea">
              <MessageSquareText /> Say hi
            </Link>
          </Button>
        ) : n.type === "EVENT" ? (
          <Button size="sm" variant="secondary" asChild>
            <Link href={n.href}>View</Link>
          </Button>
        ) : n.targetThumbUrl ? (
          <span className="relative block size-12 overflow-hidden rounded-[10px]">
            <Image src={n.targetThumbUrl} alt="" fill sizes="48px" className="object-cover" />
          </span>
        ) : null}
        {unread && <span className="size-2 rounded-full bg-primary" aria-label="Unread" />}
      </span>
    </li>
  )
}
