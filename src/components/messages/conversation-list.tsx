"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Heart, Pencil, Search, Users } from "lucide-react"

import { CountBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { DEMO_NOW } from "@/lib/api/config"
import { chatTime, hasKhmer } from "@/lib/format"
import { cn } from "@/lib/utils"
import { notes } from "@/mocks/social"
import type { ConversationResponse } from "@/types/api"

type Folder = "inbox" | "unread" | "requests" | "sneh"

/** Chat list column (Figma: Messages · Desktop left pane / Messages · Mobile · Inbox). */
export function ConversationList({
  conversations,
  activeId,
}: {
  conversations: ConversationResponse[]
  activeId?: string
}) {
  const [folder, setFolder] = useState<Folder>("inbox")
  const [q, setQ] = useState("")
  const counts = {
    unread: conversations.filter((c) => c.unreadCount > 0 && !c.isRequest).length,
    requests: conversations.filter((c) => c.isRequest).length,
    sneh: conversations.filter((c) => c.type === "SNEH").length,
  }
  const list = conversations
    .filter((c) =>
      folder === "requests"
        ? c.isRequest
        : folder === "unread"
          ? c.unreadCount > 0 && !c.isRequest
          : folder === "sneh"
            ? c.type === "SNEH"
            : !c.isRequest,
    )
    .filter(
      (c) => c.title.toLowerCase().includes(q.toLowerCase()) || c.lastMessage.toLowerCase().includes(q.toLowerCase()),
    )

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-6 pb-3">
        <h1 className="text-h2">Messages</h1>
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" aria-label="New group" className="bg-subtle text-foreground">
            <Users />
          </Button>
          <Button size="icon" aria-label="New message">
            <Pencil />
          </Button>
        </div>
      </div>
      <div className="px-4">
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
          <Search className="size-5 text-muted-foreground" />
          <span className="sr-only">Search chats</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search chats"
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
          />
        </label>
      </div>

      {/* Notes row */}
      <ul className="mt-3 scrollbar-none flex gap-1 overflow-x-auto px-4 pt-1" aria-label="Notes">
        {notes.map((n) => (
          <li key={n.user.id} className="relative flex w-[92px] shrink-0 flex-col items-center pt-7">
            <span
              lang={hasKhmer(n.text) ? "km" : undefined}
              className={cn(
                "absolute top-0 left-1/2 max-w-[90px] -translate-x-1/2 truncate rounded-full border border-line bg-surface px-2.5 py-1 text-caption shadow-xs",
                n.isMe ? "text-faint" : "text-foreground",
                hasKhmer(n.text) && "font-khmer",
              )}
            >
              {n.text}
            </span>
            <UserAvatar src={n.user.avatarUrl} alt="" size={60} online={!n.isMe} />
            <span className="mt-1 text-caption">{n.isMe ? "Your note" : n.user.displayName.split(" ")[0]}</span>
          </li>
        ))}
      </ul>

      <div role="tablist" aria-label="Folders" className="mt-3 scrollbar-none flex gap-1.5 overflow-x-auto px-4 pb-2">
        {(
          [
            ["inbox", "Inbox", 0],
            ["unread", "Unread", counts.unread],
            ["requests", "Requests", counts.requests],
            ["sneh", "Sneh", counts.sneh],
          ] as const
        ).map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={folder === id}
            onClick={() => setFolder(id)}
            className={cn(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-label-m outline-none focus-visible:shadow-focus",
              folder === id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            {label}
            {n > 0 && <CountBadge count={n} className="h-[18px] min-w-[18px] px-1 text-[11px]" />}
          </button>
        ))}
      </div>

      <ul className="flex-1 overflow-y-auto px-2.5 pb-4" aria-label="Conversations">
        {folder === "requests" && list.length > 0 && (
          <li className="px-3 pt-1 pb-2 text-caption text-faint">
            People you don’t follow. They won’t know you’ve seen a request until you reply.{" "}
            <Link href="/messages/requests" className="font-semibold text-brand-text hover:underline">
              Review all
            </Link>
          </li>
        )}
        {list.map((c) => (
          <li key={c.id}>
            <ConversationRow c={c} active={c.id === activeId} />
          </li>
        ))}
        {list.length === 0 && (
          <li className="px-4 py-10 text-center text-body-m text-muted-foreground">Nothing here yet.</li>
        )}
      </ul>
    </div>
  )
}

function ConversationRow({ c, active }: { c: ConversationResponse; active: boolean }) {
  const unread = c.unreadCount > 0
  const km = hasKhmer(c.lastMessage)
  return (
    <Link
      href={`/messages/${c.id}`}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-[18px] px-3 py-3 transition-colors outline-none focus-visible:shadow-focus",
        active ? "bg-brand-soft" : "hover:bg-subtle",
      )}
    >
      {c.type === "GROUP" ? (
        <span className="relative size-12 shrink-0">
          <span className="absolute top-0 right-0 size-8 overflow-hidden rounded-full border-2 border-surface">
            <Image src={c.participants[0].avatarUrl} alt="" fill sizes="64px" className="object-cover" />
          </span>
          <span className="absolute bottom-0 left-0 size-8 overflow-hidden rounded-full border-2 border-surface">
            <Image src={c.participants[1].avatarUrl} alt="" fill sizes="64px" className="object-cover" />
          </span>
        </span>
      ) : (
        <span className="relative shrink-0">
          <UserAvatar src={c.avatarUrl} alt="" size={48} online={c.isOnline && c.type !== "SNEH"} />
          {c.type === "SNEH" && (
            <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-pink text-white">
              <Heart className="size-2.5 fill-current" />
            </span>
          )}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-title-s", unread && "font-bold")}>{c.title}</span>
          <span
            className={cn("ml-auto shrink-0 text-caption", unread ? "font-semibold text-brand-text" : "text-faint")}
          >
            {chatTime(c.lastMessageAt, DEMO_NOW)}
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span
            lang={km ? "km" : undefined}
            className={cn(
              "truncate",
              km ? "font-khmer text-km-small" : "text-body-s",
              unread ? "font-semibold text-foreground" : "text-muted-foreground",
            )}
          >
            {c.isTyping ? <span className="text-brand-text">typing…</span> : c.lastMessage}
          </span>
          {unread && <CountBadge count={c.unreadCount} className="ml-auto h-[20px] min-w-[20px]" />}
        </span>
      </span>
    </Link>
  )
}
