"use client"

/**
 * Inbox column: folders (GET /conversations?folder=inbox|unread|requests|dating, cursor paging),
 * search (?q=), notes row, new chat / new group. Rows glide to the top when a live message
 * arrives (ChatLive patches the SWR cache), and hovering a row prefetches the thread.
 */
import { memo, useDeferredValue, useEffect, useState } from "react"
import { unstable_serialize as serialize, useSWRConfig, type Cache } from "swr"
import Link from "next/link"
import { BellOff, Heart, MessageSquareText, Pencil, Pin, Search, StickyNote, Users, X } from "lucide-react"

import { CountBadge, EmptyState } from "@/components/shared/bits"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
import { conversationAvatar, conversationTitle, MESSAGE_PAGE, previewText } from "./chat-utils"
import { NotesRow, ShareNoteDialog } from "./notes-row"
import { ConversationRowsSkeleton } from "./page-skeletons"

export { MESSAGE_PAGE } from "./chat-utils"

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

/**
 * True once we know the person has no chats at all (inbox and requests both empty). Then the folder
 * tabs and search hide, and on desktop the left pane steps aside so the one empty state owns the screen.
 * Same keys + fetchers as the lists below (shared cache, no extra requests).
 */
export function useNoChats() {
  const inbox = useCursorList(keys.conversations("inbox"), folderFetcher("inbox"))
  const requests = useCursorList(keys.conversations("requests"), folderFetcher("requests"))
  return (
    !inbox.isLoading && !requests.isLoading && !inbox.error && inbox.items.length === 0 && requests.items.length === 0
  )
}

/**
 * Pending message requests (first page of folder=requests, shared cache). GET /conversations/unread-count
 * only counts the inbox, so the nav badge can add this (or show a dot when count > 0).
 */
export function usePendingRequests() {
  const list = useCursorList(keys.conversations("requests"), folderFetcher("requests"))
  return { count: list.items.length, more: list.hasMore, first: list.items[0] ?? null }
}

export function ConversationList({ activeId }: { activeId?: string }) {
  const noChats = useNoChats()
  const { t } = useLocale()
  const [folder, setFolder] = useState<ConversationFolder>("inbox")
  // The tab indicator moves on the click; the list swaps in a deferred (non-blocking) render
  const shown = useDeferredValue(folder)
  const [q, setQ] = useState("")
  const query = useDebounced(q.trim())
  const [newChat, setNewChat] = useState(false)
  const [newGroup, setNewGroup] = useState(false)
  const [shareNote, setShareNote] = useState(false)

  const list = useCursorList(
    query ? ["conversations-search", shown, query] : keys.conversations(shown),
    folderFetcher(shown, query || undefined),
  )
  // Counts for the tabs (the unread first page is also what the nav badge reads)
  const unread = useCursorList(keys.conversations("unread"), folderFetcher("unread"))
  const requests = useCursorList(keys.conversations("requests"), folderFetcher("requests"))
  // Inbox / Unread / Requests are loaded above; warm Sneh too so every folder switch is instant
  useEffect(() => {
    const id = setTimeout(
      () => prefetch([...keys.conversations("dating"), "page", null], () => folderFetcher("dating")(null)),
      1500,
    )
    return () => clearTimeout(id)
  }, [])
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  // Chats that turned out to be gone (ended Sneh match, removed from a group) leave the list at once
  const goneIds = useGoneSet()
  const items = goneIds.size ? list.items.filter((c) => !goneIds.has(c.id)) : list.items
  const register = useFlip(items.map((c) => c.id).join())

  const counts: Partial<Record<ConversationFolder, number>> = {
    // The open chat is being read right now: never counted as unread
    unread: unread.items.filter((c) => c.id !== activeId).length,
    requests: requests.items.length,
  }

  return (
    <div className="flex h-full flex-col">
      {/* md+: room for the shell's fixed notification bell (top-right) while this column touches it */}
      <div className="flex items-center justify-between px-5 pt-6 pb-3 md:pr-16 lg:pr-5">
        <h1 className="text-h2">{t({ en: "Messages", km: "សារ" })}</h1>
        {/* The one filled brand button of this view: New message · New group · Share a note */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="press max-md:size-11" aria-label={t({ en: "New", km: "ថ្មី" })}>
              <Pencil />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            <DropdownMenuItem onSelect={() => setNewChat(true)}>
              <Pencil /> {t({ en: "New message", km: "សារថ្មី" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setNewGroup(true)}>
              <Users /> {t({ en: "New group", km: "ក្រុមថ្មី" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setShareNote(true)}>
              <StickyNote /> {t({ en: "Share a note", km: "ចែករំលែកកំណត់ចំណាំ" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={cn("px-4", noChats && !q && "hidden")}>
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

      {/* Folders appear with the first chat (design audit §14) */}
      {!noChats && <FolderTabs value={folder} onChange={setFolder} counts={counts} />}

      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        {shown === "requests" && !query && list.items.length > 0 && (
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
          <ConversationRowsSkeleton />
        ) : list.error && list.items.length === 0 ? (
          <InlineError className="mx-2 mt-2" compact error={list.error} onRetry={() => void list.refresh()} />
        ) : items.length === 0 ? (
          shown === "inbox" && !query && requests.items.length > 0 ? (
            // Requests stay private (not auto-accepted), but an empty inbox points at them
            <RequestsNudge people={requests.items} more={requests.hasMore} />
          ) : (
            <EmptyFolder folder={shown} searching={!!query} onNew={() => setNewChat(true)} />
          )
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
        {!list.isLoading && <ListFooter list={list} skeleton={<ConversationRowsSkeleton count={1} />} />}
        {query && <MessageResults query={query} />}
      </div>

      <NewChatDialog open={newChat} onOpenChange={setNewChat} />
      <NewGroupDialog open={newGroup} onOpenChange={setNewGroup} />
      <ShareNoteDialog open={shareNote} onOpenChange={setShareNote} />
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
  // Sneh tab appears once Sneh is set up (design audit §5)
  const snehReady = !!useMaybeMe()?.dating?.status
  return (
    <div className="mx-4 mt-3 mb-2">
      <SegmentedTabs
        stretch
        ariaLabel={t({ en: "Folders", km: "ថត" })}
        value={value}
        onChange={onChange}
        items={FOLDER_TABS.filter((f) => f.id !== "dating" || snehReady).map((f) => ({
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
      <UserAvatar
        src={conversationAvatar(c)}
        name={conversationTitle(c)}
        alt=""
        size={size}
        online={c.type === "regular" && c.otherUserOnline}
      />
      {c.type === "dating" && (
        <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-pink text-white">
          <Heart className="size-2.5 fill-current" />
        </span>
      )}
    </span>
  )
}

/** Memoized: a live message re-renders only the row that changed (rows keep their object identity) */
const ConversationRow = memo(function ConversationRow({ c, active }: { c: ConversationResponse; active: boolean }) {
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
      onTouchStart={() => prefetchThread(cache, c.id)}
      className={cn(
        "flex items-center gap-3 rounded-[18px] px-3 py-3 transition-colors duration-micro outline-none focus-visible:shadow-focus",
        active ? "bg-brand-soft" : "hover:bg-subtle",
      )}
    >
      <ConversationAvatar c={c} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-title-s", unread && "font-bold")}>{conversationTitle(c)}</span>
          {c.pinned && (
            <Pin className="size-3.5 shrink-0 rotate-45 text-faint" aria-label={t({ en: "Pinned", km: "បានខ្ទាស់" })} />
          )}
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
})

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
      className={cn("animate-fade-in py-10", folder === "inbox" && "lg:hidden")}
      icon={<MessageSquareText />}
      title={t(copy[folder].title)}
      description={t(copy[folder].text)}
      action={
        folder === "inbox" ? (
          <Button variant="outline" className="press max-md:h-11" onClick={onNew}>
            <Pencil /> {t({ en: "New message", km: "សារថ្មី" })}
          </Button>
        ) : undefined
      }
    />
  )
}

/** Inbox search also finds messages (GET /messages/search) — a result opens that chat */
function MessageResults({ query }: { query: string }) {
  const { t, locale } = useLocale()
  const list = useCursorList(["message-search", query], (cursor) => api.messages.search(query, { cursor, limit: 20 }))
  if (!list.isLoading && list.items.length === 0) return null
  return (
    <section className="mt-2 animate-fade-in" aria-label={t({ en: "Messages", km: "សារ" })}>
      <h2
        lang={locale}
        className={cn("px-3 pt-2 pb-1 text-overline text-muted-foreground", locale === "en" && "uppercase")}
      >
        {t({ en: "Messages", km: "សារ" })}
      </h2>
      {list.isLoading ? (
        <ConversationRowsSkeleton count={2} />
      ) : (
        <ul>
          {list.items.map((m) => {
            const km = hasKhmer(m.text ?? "")
            return (
              <li key={m.id}>
                <Link
                  href={`/messages/${m.conversationId}`}
                  className="flex items-center gap-3 rounded-[18px] px-3 py-3 outline-none hover:bg-subtle focus-visible:shadow-focus"
                >
                  <UserAvatar src={m.sender?.avatarUrl} name={m.sender?.displayName} alt="" size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-title-s">{m.sender?.displayName}</span>
                      <RelativeTime iso={m.createdAt} className="ml-auto shrink-0 text-caption text-faint" />
                    </span>
                    <span
                      lang={km ? "km" : undefined}
                      className={cn(
                        "line-clamp-2 text-muted-foreground",
                        km ? "font-khmer text-km-small" : "text-body-s",
                      )}
                    >
                      {m.text}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <ListFooter list={list} skeleton={<ConversationRowsSkeleton count={1} />} />
    </section>
  )
}

/** "1 message request from Dara — View" / "3 message requests — View" at the top of an empty inbox */
function RequestsNudge({ people, more }: { people: ConversationResponse[]; more: boolean }) {
  const { t, locale } = useLocale()
  const n = people.length
  const name = conversationTitle(people[0])
  const label =
    n === 1 && !more
      ? t({ en: `1 message request from ${name}`, km: `សំណើសារ ១ ពី ${name}` })
      : t({ en: `${n}${more ? "+" : ""} message requests`, km: `សំណើសារ ${n}${more ? "+" : ""}` })
  return (
    <Link
      href="/messages/requests"
      className="mx-1 mt-1 flex animate-enter items-center gap-3 rounded-[18px] border border-line bg-brand-soft/50 px-3 py-3 outline-none hover:bg-brand-soft focus-visible:shadow-focus max-md:min-h-14"
    >
      <ConversationAvatar c={people[0]} size={44} />
      <span className="min-w-0 flex-1">
        <span lang={locale} className="line-clamp-2 text-title-s">
          {label}
        </span>
        <span lang={locale} className="block truncate text-caption text-muted-foreground">
          {t({ en: "They won’t know you’ve seen it until you accept", km: "គេមិនដឹងថាអ្នកបានឃើញទេ រហូតដល់អ្នកទទួល" })}
        </span>
      </span>
      <span lang={locale} className="shrink-0 text-label-m text-brand-text">
        {t({ en: "View", km: "មើល" })}
      </span>
    </Link>
  )
}
