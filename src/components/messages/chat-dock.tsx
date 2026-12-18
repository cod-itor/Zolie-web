"use client"

/**
 * Messenger-style docked chats (desktop ≥ 1024 px, not on /messages). Mounted once in the app shell,
 * so windows, scroll position and drafts survive navigation.
 *
 *   openChatWindow(conversationId)   open / bring to front (other areas: right-rail Contacts, …)
 *   openChatWithUser(userId)         POST /conversations {userId}, then open it (profile "Message")
 *
 * Up to 3 windows side by side (≈328×455); more minimise into avatar bubbles (stacked, unread badge).
 * A live message from someone opens / bumps their bubble. Where the dock isn't shown (phones, /messages)
 * both functions navigate to the full chat instead.
 */
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { X } from "lucide-react"
import { useSWRConfig } from "swr"

import { CountBadge } from "@/components/shared/bits"
import { useMediaQuery } from "@/hooks/use-media-query"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"

import { findConversation } from "./chat-live"
import { isGone, Store, useStore } from "./chat-store"
import { BubbleMenuHost } from "./chat-bubble"
import { ChatSWR } from "./chat-swr"
import { conversationTitle } from "./chat-utils"
import { ConversationAvatar } from "./conversation-list"
import { Thread } from "./thread"

const MAX_OPEN = 3
const MAX_BUBBLES = 6

interface DockWindow {
  id: string
  minimized: boolean
}

const dockStore = new Store<DockWindow[]>([])
/** Set by the mounted <ChatDock/>: whether windows can be shown, and how to navigate otherwise */
let dockActive = false
let navigate: ((href: string) => void) | null = null

function place(list: DockWindow[], id: string, minimized: boolean): DockWindow[] {
  const rest = list.filter((w) => w.id !== id)
  let next = [{ id, minimized }, ...rest]
  if (!minimized) {
    // Keep at most MAX_OPEN windows open: the oldest open ones fold into bubbles
    let open = 0
    next = next.map((w) => (w.minimized ? w : ++open > MAX_OPEN ? { ...w, minimized: true } : w))
  }
  // Cap the bubble stack
  let bubbles = 0
  return next.filter((w) => !w.minimized || ++bubbles <= MAX_BUBBLES)
}

/** Open (or bring to front) a docked chat window for a conversation. */
export function openChatWindow(conversationId: string) {
  if (!dockActive) {
    // Phones and /messages: the full chat page (the shell always mounts <ChatDock/>, which sets this)
    navigate?.(`/messages/${conversationId}`)
    return
  }
  dockStore.set((list) => place(list, conversationId, false))
}

/** Open the 1:1 chat with a user (POST /conversations) in a docked window. */
export async function openChatWithUser(userId: string) {
  const c = await api.conversations.open(userId)
  openChatWindow(c.id)
  return c
}

function minimize(id: string) {
  dockStore.set((list) => list.map((w) => (w.id === id ? { ...w, minimized: true } : w)))
}
function close(id: string) {
  dockStore.set((list) => list.filter((w) => w.id !== id))
}

export function ChatDock() {
  const pathname = usePathname()
  const router = useRouter()
  const desktop = useMediaQuery("(min-width: 1024px)")
  const me = useMaybeMe()
  const { cache } = useSWRConfig()
  const windows = useStore(dockStore, (s) => s)
  const active = desktop && !!me && !pathname.startsWith("/messages")

  useEffect(() => {
    dockActive = active
    navigate = (href) => router.push(href)
    return () => {
      dockActive = false
      navigate = null
    }
  }, [active, router])

  // A new message from someone else opens / bumps their bubble (unless muted or already open)
  useRealtime("messages", (m) => {
    if (!active || !me || m.senderId === me.id || m.type === "system" || isGone(m.conversationId)) return
    if (findConversation(cache, m.conversationId)?.muted) return
    dockStore.set((list) => {
      const w = list.find((x) => x.id === m.conversationId)
      if (w && !w.minimized) return list
      return place(list, m.conversationId, true)
    })
  })

  if (!active || windows.length === 0) return null
  const open = windows.filter((w) => !w.minimized).reverse() // newest window next to the bubbles
  const bubbles = windows.filter((w) => w.minimized)

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-0 z-40 flex items-end gap-3"
      aria-label="Chats"
      role="region"
    >
      {open.map((w) => (
        <div
          key={w.id}
          className="pointer-events-auto flex h-[455px] w-[328px] animate-slide-up flex-col overflow-hidden rounded-t-[16px] border border-b-0 border-line bg-surface shadow-[0_12px_40px_-12px_rgb(13_6_32/0.35)]"
        >
          <ChatSWR>
            <BubbleMenuHost>
              <Thread id={w.id} dock={{ onClose: () => close(w.id), onMinimize: () => minimize(w.id) }} />
            </BubbleMenuHost>
          </ChatSWR>
        </div>
      ))}
      {bubbles.length > 0 && (
        <ul className="pointer-events-auto mb-4 flex flex-col-reverse gap-2.5">
          {bubbles.map((w) => (
            <Bubble key={w.id} id={w.id} />
          ))}
        </ul>
      )}
    </div>
  )
}

function Bubble({ id }: { id: string }) {
  const { t } = useLocale()
  const { data: c } = useApi(isGone(id) ? null : keys.conversation(id), () => api.conversations.get(id))
  const name = c ? conversationTitle(c) : ""
  return (
    <li className="group/bubble relative animate-pop">
      <button
        type="button"
        onClick={() => openChatWindow(id)}
        title={name}
        aria-label={t({ en: `Open chat with ${name}`, km: `បើកការជជែកជាមួយ ${name}` })}
        className="block press rounded-full shadow-[0_8px_24px_-8px_rgb(13_6_32/0.45)] outline-none focus-visible:shadow-focus"
      >
        {c ? (
          <ConversationAvatar c={c} size={52} />
        ) : (
          <span className="block size-[52px] animate-pulse rounded-full bg-subtle" />
        )}
      </button>
      {!!c?.unreadCount && (
        <CountBadge count={c.unreadCount} className="pointer-events-none absolute -top-1 -left-1 animate-pop" />
      )}
      <button
        type="button"
        onClick={() => close(id)}
        aria-label={t({ en: `Close chat with ${name}`, km: `បិទការជជែកជាមួយ ${name}` })}
        className={cn(
          "absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full border border-line bg-surface text-muted-foreground shadow-sm outline-none",
          "opacity-0 transition-opacity duration-micro group-hover/bubble:opacity-100 focus-visible:opacity-100",
        )}
      >
        <X className="size-3" />
      </button>
    </li>
  )
}
