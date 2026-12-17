"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  BellOff,
  Check,
  Ellipsis,
  Image as ImageIcon,
  Info,
  LogOut,
  Mic,
  Plus,
  Search,
  Send,
  Smile,
  UserPlus,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { sendMessage } from "@/lib/api/mutations"
import { shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { me } from "@/mocks/users"
import type { ConversationResponse, MessageResponse } from "@/types/api"

import { ChatBubble } from "./chat-bubble"

function dayLabel(iso: string) {
  const d = shortDate(iso)
  if (d === "15 Nov") return "Today"
  if (d === "14 Nov") return "Yesterday"
  return d
}

/** Chat thread (Figma: Messages · Desktop right pane / Messages · Mobile · Thread / Group chat · Info). */
export function Thread({ conversation, initial }: { conversation: ConversationResponse; initial: MessageResponse[] }) {
  const [messages, setMessages] = useState(initial)
  const [text, setText] = useState("")
  const [infoOpen, setInfoOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const isGroup = conversation.type === "GROUP"
  const first = conversation.title.split(" ")[0]

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" })
  }, [messages.length])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    const id = `local-${Date.now()}`
    setMessages((m) => [
      ...m,
      {
        id,
        conversationId: conversation.id,
        sender: me,
        type: "TEXT",
        text: t,
        createdAt: new Date().toISOString(),
        status: "SENDING",
      },
    ])
    setText("")
    await sendMessage(conversation.id, t)
    setMessages((m) => m.map((x) => (x.id === id ? { ...x, status: "SENT" } : x)))
  }

  return (
    <div className="flex h-dvh min-w-0 flex-1">
      <section aria-label={`Chat with ${conversation.title}`} className="flex min-w-0 flex-1 flex-col bg-background">
        <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-5">
          <Link
            href="/messages"
            aria-label="Back to chats"
            className="flex size-10 items-center justify-center rounded-full hover:bg-subtle lg:hidden"
          >
            <ArrowLeft className="size-6" />
          </Link>
          <UserAvatar
            src={conversation.avatarUrl}
            alt=""
            size={44}
            ring={isGroup ? "none" : "story"}
            online={conversation.isOnline}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-title-m">{conversation.title}</p>
            <p
              className={cn("truncate text-caption", conversation.isOnline || isGroup ? "text-success" : "text-faint")}
            >
              {isGroup ? (
                <span className="text-brand-text">
                  {conversation.participants.length + 2} members · Visal is typing…
                </span>
              ) : conversation.isOnline ? (
                "Active now"
              ) : (
                "Active 2h ago"
              )}
            </p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Search in chat" className="hidden sm:inline-flex">
            <Search />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Mute notifications"
            className="hidden sm:inline-flex"
            onClick={() => toast("Notifications muted for this chat")}
          >
            <BellOff />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Chat info"
            aria-pressed={infoOpen}
            onClick={() => setInfoOpen((o) => !o)}
          >
            <Info />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 md:px-6" aria-live="polite">
          <ol className="mx-auto flex max-w-[720px] flex-col gap-3">
            {messages.map((m, idx) => {
              const day = dayLabel(m.createdAt)
              const showDay = idx === 0 || day !== dayLabel(messages[idx - 1].createdAt)
              const mine = m.sender.id === me.id
              const prev = messages[idx - 1]
              const showName = isGroup && !mine && m.type !== "SYSTEM" && prev?.sender.id !== m.sender.id
              return (
                <li key={m.id} className="flex flex-col gap-3">
                  {showDay && (
                    <div className="flex items-center gap-3 text-caption text-faint" role="separator">
                      <span className="h-px flex-1 bg-line" />
                      {day}
                      <span className="h-px flex-1 bg-line" />
                    </div>
                  )}
                  {m.type === "SYSTEM" ? (
                    <p className="self-center rounded-full bg-subtle px-3 py-1 text-caption text-muted-foreground">
                      {m.text}
                    </p>
                  ) : (
                    <div className={cn("flex items-end gap-2", mine && "justify-end")}>
                      {!mine && isGroup && (
                        <UserAvatar
                          src={m.sender.avatarUrl}
                          alt=""
                          size={28}
                          className={cn(messages[idx + 1]?.sender.id === m.sender.id && "invisible")}
                        />
                      )}
                      <div className={cn("flex min-w-0 flex-col", mine ? "items-end" : "items-start")}>
                        {showName && (
                          <span className="mb-1 ml-1 text-caption text-muted-foreground">
                            {m.sender.displayName.split(" ")[0]}
                          </span>
                        )}
                        <ChatBubble
                          message={m}
                          mine={mine}
                          showMeta={!messages[idx + 1] || messages[idx + 1].sender.id !== m.sender.id || mine}
                        />
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
            {conversation.isTyping && (
              <li className="flex items-end gap-2" aria-label={`${first} is typing`}>
                <UserAvatar src={conversation.avatarUrl} alt="" size={28} />
                <span className="flex gap-1 rounded-full border border-line bg-bubble-received px-3.5 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-2 animate-bounce rounded-full bg-faint"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </span>
              </li>
            )}
          </ol>
          <div ref={endRef} />
        </div>

        <form
          onSubmit={send}
          className="flex shrink-0 items-center gap-1 border-t border-line bg-surface px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-5"
        >
          <Button type="button" variant="ghost" size="icon" aria-label="More attachments" className="text-brand-text">
            <Plus />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Send a photo" className="text-brand-text">
            <ImageIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Record a voice note"
            className="hidden text-brand-text sm:inline-flex"
          >
            <Mic />
          </Button>
          <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-subtle pr-3 pl-4 focus-within:shadow-focus">
            <span className="sr-only">Message {first}</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${first}…`}
              className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
            />
            <Smile className="size-5 text-muted-foreground" aria-hidden="true" />
          </label>
          <Button type="submit" size="icon" aria-label="Send" disabled={!text.trim()} className="ml-1">
            <Send />
          </Button>
        </form>
      </section>

      {/* Info: right column on wide screens, sheet on small ones */}
      {infoOpen && (
        <aside
          aria-label="Chat info"
          className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-line bg-surface p-5 xl:block"
        >
          <ChatInfo conversation={conversation} onClose={() => setInfoOpen(false)} />
        </aside>
      )}
      <Sheet open={infoOpen} onOpenChange={setInfoOpen}>
        <SheetContent side="right" className="w-[340px] overflow-y-auto p-5 xl:hidden">
          <SheetTitle className="sr-only">Chat info</SheetTitle>
          <SheetDescription className="sr-only">Members and settings for this chat</SheetDescription>
          <ChatInfo conversation={conversation} />
        </SheetContent>
      </Sheet>
    </div>
  )
}

function ChatInfo({ conversation, onClose }: { conversation: ConversationResponse; onClose?: () => void }) {
  const isGroup = conversation.type === "GROUP"
  const [name, setName] = useState(conversation.title)
  const members = isGroup
    ? [
        { u: conversation.participants[0], role: "Admin" },
        { u: conversation.participants[1], role: "Admin" },
        { u: me, role: "Member", you: true },
        ...conversation.participants.slice(2).map((u) => ({ u, role: "Member" })),
        {
          u: { id: "u_nary", username: "nary.sok", displayName: "Nary Sok", avatarUrl: "/images/avatars/nary.webp" },
          role: "Invited",
        },
      ]
    : []
  return (
    <div className="flex flex-col items-center text-center">
      {onClose && (
        <Button variant="ghost" size="icon" aria-label="Close info" className="self-end" onClick={onClose}>
          <X />
        </Button>
      )}
      {isGroup ? (
        <span
          className="flex size-[88px] items-center justify-center rounded-full bg-sunrise text-[40px]"
          aria-hidden="true"
        >
          🏝️
        </span>
      ) : (
        <UserAvatar src={conversation.avatarUrl} alt="" size={88} ring="story" />
      )}
      {isGroup ? (
        <form
          className="mt-4 flex h-11 w-full items-center gap-2 rounded-[14px] border-[1.5px] border-primary px-3"
          onSubmit={(e) => (e.preventDefault(), toast.success("Group renamed"))}
        >
          <label className="sr-only" htmlFor="group-name">
            Group name
          </label>
          <input
            id="group-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-title-m outline-none"
          />
          <button
            type="submit"
            aria-label="Save name"
            className="flex size-7 items-center justify-center rounded-full bg-primary text-white"
          >
            <Check className="size-4" />
          </button>
        </form>
      ) : (
        <p className="mt-3 text-title-l">{conversation.title}</p>
      )}
      <p className="mt-1.5 text-caption text-faint">
        {isGroup ? `Group · ${members.length} members · created by Visal` : "Connected on Zolie"}
      </p>
      <div className="mt-4 grid w-full grid-cols-4 gap-2">
        {[
          [UserPlus, "Add"],
          [BellOff, "Mute"],
          [ImageIcon, "Media"],
          [LogOut, isGroup ? "Leave" : "Block"],
        ].map(([Icon, label], i) => {
          const I = Icon as typeof Plus
          return (
            <button
              key={label as string}
              type="button"
              className={cn(
                "flex flex-col items-center gap-1 rounded-[14px] bg-subtle py-3 text-caption hover:bg-pressed",
                i === 3 && "text-danger",
              )}
            >
              <I className="size-5" /> {label as string}
            </button>
          )
        })}
      </div>
      {isGroup && (
        <section className="mt-5 w-full text-left">
          <h3 className="flex justify-between text-title-s">
            Members <span className="text-caption text-faint">{members.length}</span>
          </h3>
          <ul className="mt-2 flex flex-col">
            {members.map(({ u, role, you }) => (
              <li key={u.id} className="flex items-center gap-3 py-2">
                <UserAvatar src={u.avatarUrl} alt="" size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-title-s">
                    {u.displayName}
                    {you ? " (you)" : ""}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 inline-flex rounded-full px-2 text-label-s",
                      role === "Admin"
                        ? "bg-brand-soft text-on-soft"
                        : role === "Invited"
                          ? "bg-sun-soft text-warning"
                          : "bg-subtle text-muted-foreground",
                    )}
                  >
                    {role}
                  </span>
                </span>
                {!you && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Options for ${u.displayName}`}>
                        <Ellipsis />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/u/${u.username}`}>View profile</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>Make admin</DropdownMenuItem>
                      <DropdownMenuItem>Message</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive">Remove from group</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
