"use client"

/**
 * Inbox column: folders (GET /conversations?folder=inbox|unread|requests|dating, cursor paging),
 * search (?q=), notes row, new chat / new group. Rows glide to the top when a live message
 * arrives (ChatLive patches the SWR cache), and hovering a row prefetches the thread.
 */
import { useEffect, useState } from "react"
import { unstable_serialize as serialize, useSWRConfig, type Cache } from "swr"
import Link from "next/link"
import { BellOff, Heart, MessageSquareText, Pencil, Search, Users, X } from "lucide-react"

import { CountBadge, EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { hasKhmer } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ConversationFolder, ConversationResponse } from "@/types/api"

import { NewChatDialog, NewGroupDialog } from "./chat-dialogs"
import { infKey, isGoneError } from "./chat-live"
import { useFlip } from "./chat-motion"
import { isGone, markGone, useGoneSet, useTyping } from "./chat-store"
import { conversationAvatar, conversationTitle, previewText } from "./chat-utils"
import { NotesRow } from "./notes-row"

export const MESSAGE_PAGE = 30

const FOLDER_TABS: { id: ConversationFolder; label: Copy }[] = [
  { id: "inbox", label: { en: "Inbox", km: "ប្រអប់សារ" } },
  { id: "unread", label: { en: "Unread", km: "មិនទាន់អាន" } },
  { id: "requests", label: { en: "Requests", km: "សំណើ" } },
  { id: "dating", label: { en: "Sneh", km: "ស្នេហ៍" } },
]

/** Same key + fetcher as the thread, so hovering a row warms both requests. */
export function prefetchThread(cache: Cache, id: string) {
  if (isGone(id)) return
  // Only when nothing is cached yet: SWR's preload refetches on every call once a page consumed it
  if (!cache.get(serialize(keys.conversation(id)))?.data) {
    prefetch(keys.conversation(id), () =>
      api.conversations.get(id).catch((e) => {
        if (isGoneError(e)) markGone(id) // never asked for again; the row disappears
        throw e
      }),
    )
  }
  if (!cache.get(infKey(keys.messages(id)))?.data) {
    prefetch([...keys.messages(id), "page", null], () => api.conversations.messages(id, { limit: MESSAGE_PAGE }))
  }
}

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

const folderFetcher = (folder: ConversationFolder, q?: string) => (cursor: string | null) =>
  api.conversations.list(folder, { cursor, limit: 20, ...(q ? { q } : {}) })

export function ConversationList({ activeId }: { activeId?: string }) {
  const { t } = useLocale()
  const [folder, setFolder] = useState<ConversationFolder>("inbox")
  const [q, setQ] = useState("")
  const query = useDebounced(q.trim())
  const [newChat, setNewChat] = useState(false)
  const [newGroup, setNewGroup] = useState(false)

  const list = useCursorList(
    query ? ["conversations-search", folder, query] : keys.conversations(folder),
    folderFetcher(folder, query || undefined),
  )
  // Counts for the tabs (the unread first page is also what the nav badge reads)
  const unread = useCursorList(keys.conversations("unread"), folderFetcher("unread"))
  const requests = useCursorList(keys.conversations("requests"), folderFetcher("requests"))
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  // Chats that turned out to be gone (ended Sneh match, removed from a group) leave the list at once
  const goneIds = useGoneSet()
  const items = goneIds.size ? list.items.filter((c) => !goneIds.has(c.id)) : list.items
  const register = useFlip(items.map((c) => c.id).join())

  const counts: Partial<Record<ConversationFolder, number>> = {
    unread: unread.items.length,
    requests: requests.items.length,
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pt-6 pb-3">
        <h1 className="text-h2">{t({ en: "Messages", km: "សារ" })}</h1>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="icon"
            className="press bg-subtle text-foreground"
            aria-label={t({ en: "New group", km: "ក្រុមថ្មី" })}
            onClick={() => setNewGroup(true)}
          >
            <Users />
          </Button>
          <Button
            size="icon"
            className="press"
            aria-label={t({ en: "New message", km: "សារថ្មី" })}
            onClick={() => setNewChat(true)}
          >
            <Pencil />
          </Button>
        </div>
      </div>

      <div className="px-4">
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
          <Search className="size-5 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t({ en: "Search chats", km: "ស្វែងរកការជជែក" })}</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={50}
            placeholder={t({ en: "Search chats", km: "ស្វែងរកការជជែក" })}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label={t({ en: "Clear search", km: "សម្អាតការស្វែងរក" })}
              className="rounded-full text-muted-foreground outline-none focus-visible:shadow-focus"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {!query && <NotesRow />}

      <FolderTabs value={folder} onChange={setFolder} counts={counts} />

      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        {folder === "requests" && !query && list.items.length > 0 && (
          <p className="px-3 pt-1 pb-2 text-caption text-faint">
            {t({
              en: "People you don’t follow. They won’t know you’ve seen it until you accept.",
              km: "មនុស្សដែលអ្នកមិនបានតាមដាន។ ពួកគេមិនដឹងថាអ្នកបានឃើញទេ រហូតដល់អ្នកទទួល។",
            })}{" "}
            <Link href="/messages/requests" className="font-semibold text-brand-text hover:underline">
              {t({ en: "Review all", km: "មើលទាំងអស់" })}
            </Link>
          </p>
        )}
        {list.isLoading ? (
          <ListSkeleton />
        ) : list.error && list.items.length === 0 ? (
          <InlineError className="mx-2 mt-2" compact error={list.error} onRetry={() => void list.refresh()} />
        ) : items.length === 0 ? (
          <EmptyFolder folder={folder} searching={!!query} onNew={() => setNewChat(true)} />
        ) : (
          <ul aria-label={t({ en: "Conversations", km: "ការជជែក" })} className="relative">
            {items.map((c, i) => (
              <li
                key={c.id}
                ref={register(c.id)}
                style={staggerStyle(i, firstLoad)}
                className={cn(firstLoad && "animate-enter stagger")}
              >
                <ConversationRow c={c} active={c.id === activeId} />
              </li>
            ))}
          </ul>
        )}
        {!list.isLoading && <ListFooter list={list} />}
      </div>

      <NewChatDialog open={newChat} onOpenChange={setNewChat} />
      <NewGroupDialog open={newGroup} onOpenChange={setNewGroup} />
    </div>
  )
}

function FolderTabs({
  value,
  onChange,
  counts,
}: {
  value: ConversationFolder
  onChange: (f: ConversationFolder) => void
  counts: Partial<Record<ConversationFolder, number>>
}) {
  const { t, locale } = useLocale()
  return (
    <div className="mx-4 mt-3 mb-2">
      <SegmentedTabs
        stretch
        ariaLabel={t({ en: "Folders", km: "ថត" })}
        value={value}
        onChange={onChange}
        items={FOLDER_TABS.map((f) => ({
          id: f.id,
          lang: locale,
          label: t(f.label),
          badge: counts[f.id] ? (
            <CountBadge count={counts[f.id]!} className="h-4 min-w-4 px-1 text-[10px]" />
          ) : undefined,
        }))}
      />
    </div>
  )
}

export function ConversationAvatar({ c, size = 48 }: { c: ConversationResponse; size?: number }) {
  if (c.type === "group" && !c.avatarUrl) {
    const initials = conversationTitle(c)
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => [...w][0] ?? "")
      .join("")
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-sunrise text-title-s text-white"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {initials || <Users className="size-1/2" />}
      </span>
    )
  }
  return (
    <span className="relative shrink-0">
      <UserAvatar src={conversationAvatar(c)} alt="" size={size} online={c.type === "regular" && c.otherUserOnline} />
      {c.type === "dating" && (
        <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-pink text-white">
          <Heart className="size-2.5 fill-current" />
        </span>
      )}
    </span>
  )
}

function ConversationRow({ c, active }: { c: ConversationResponse; active: boolean }) {
  const { t } = useLocale()
  const me = useMaybeMe()
  const typing = useTyping(c.id)
  const { cache } = useSWRConfig()
  // The open thread is being read right now: never show it as unread
  const unread = !active && c.unreadCount > 0
  const preview = t(previewText(c.lastMessage, me?.id, c.type === "group"))
  const km = hasKhmer(preview)
  const at = c.lastMessageAt ?? c.createdAt

  return (
    <Link
      href={`/messages/${c.id}`}
      aria-current={active ? "page" : undefined}
      onMouseEnter={() => prefetchThread(cache, c.id)}
      onFocus={() => prefetchThread(cache, c.id)}
      className={cn(
        "flex items-center gap-3 rounded-[18px] px-3 py-3 transition-colors duration-micro outline-none focus-visible:shadow-focus",
        active ? "bg-brand-soft" : "hover:bg-subtle",
      )}
    >
      <ConversationAvatar c={c} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-title-s", unread && "font-bold")}>{conversationTitle(c)}</span>
          {c.muted && (
            <BellOff className="size-3.5 shrink-0 text-faint" aria-label={t({ en: "Muted", km: "បានបិទសំឡេង" })} />
          )}
          <span
            className={cn("ml-auto shrink-0 text-caption", unread ? "font-semibold text-brand-text" : "text-faint")}
          >
            <RelativeTime iso={at} />
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          {typing.length > 0 ? (
            <span className="flex animate-fade-in items-center gap-1.5 text-body-s text-brand-text">
              <TypingDots small />
              {t({ en: "typing…", km: "កំពុងវាយ…" })}
            </span>
          ) : (
            <span
              lang={km ? "km" : undefined}
              className={cn(
                "truncate",
                km ? "font-khmer text-km-small" : "text-body-s",
                unread ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {preview}
            </span>
          )}
          {unread && <CountBadge count={c.unreadCount} className="ml-auto h-5 min-w-5 animate-pop" />}
        </span>
      </span>
    </Link>
  )
}

export function TypingDots({ small }: { small?: boolean }) {
  return (
    <span className="flex items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn("animate-typing rounded-full bg-current", small ? "size-1" : "size-2")}
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </span>
  )
}

function EmptyFolder({
  folder,
  searching,
  onNew,
}: {
  folder: ConversationFolder
  searching: boolean
  onNew: () => void
}) {
  const { t } = useLocale()
  if (searching) {
    return (
      <p className="animate-fade-in px-4 py-10 text-center text-body-m text-muted-foreground">
        {t({ en: "No chats match your search.", km: "គ្មានការជជែកត្រូវនឹងការស្វែងរករបស់អ្នកទេ។" })}
      </p>
    )
  }
  const copy: Record<ConversationFolder, { title: Copy; text: Copy }> = {
    inbox: {
      title: { en: "No chats yet", km: "មិនទាន់មានការជជែក" },
      text: { en: "Start a conversation with a friend.", km: "ចាប់ផ្តើមការសន្ទនាជាមួយមិត្តភក្តិ។" },
    },
    unread: {
      title: { en: "All caught up", km: "អានទាំងអស់ហើយ" },
      text: { en: "You’ve read every message.", km: "អ្នកបានអានសារទាំងអស់ហើយ។" },
    },
    requests: {
      title: { en: "No requests", km: "គ្មានសំណើ" },
      text: { en: "Messages from people you don’t follow show up here.", km: "សារពីមនុស្សដែលអ្នកមិនតាមដាន នឹងបង្ហាញនៅទីនេះ។" },
    },
    dating: {
      title: { en: "No Sneh chats", km: "គ្មានការជជែកស្នេហ៍" },
      text: { en: "When you match on Sneh, your chat appears here.", km: "ពេលអ្នកត្រូវគ្នានៅស្នេហ៍ ការជជែកនឹងបង្ហាញនៅទីនេះ។" },
    },
  }
  return (
    <EmptyState
      className="animate-fade-in py-10"
      icon={<MessageSquareText />}
      title={t(copy[folder].title)}
      description={t(copy[folder].text)}
      action={
        folder === "inbox" ? (
          <Button className="press" onClick={onNew}>
            <Pencil /> {t({ en: "New message", km: "សារថ្មី" })}
          </Button>
        ) : undefined
      }
    />
  )
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-1 px-1" aria-busy="true">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-32 rounded-full" />
            <Skeleton className="h-3 w-48 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
