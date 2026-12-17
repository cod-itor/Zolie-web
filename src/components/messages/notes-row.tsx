"use client"

/**
 * Notes row above the inbox (GET /notes, PUT /me/note, DELETE /me/note).
 * The note bubble wraps up to 3 lines (no more "Share a n…" truncation) and opens a popover with
 * the full text; Khmer gets lang="km" and a taller line height so it never clips.
 */
import { useState } from "react"
import Link from "next/link"
import { Loader2, Plus, Trash2 } from "lucide-react"
import { useSWRConfig } from "swr"

import { staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMaybeMe } from "@/lib/auth/session"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { NoteResponse } from "@/types/api"

import { chatWithHref, firstName, MAX_NOTE } from "./chat-utils"
import { NotesRowSkeleton } from "./page-skeletons"

export function NotesRow() {
  const { t } = useLocale()
  const me = useMaybeMe()
  const { data, isLoading } = useApi(keys.notes, () => api.notes.feed())
  const firstLoad = useFirstLoad(!!data)
  const notes = data ?? []
  const mine = notes.find((n) => n.isMine)
  const others = notes.filter((n) => !n.isMine)

  if (isLoading) return <NotesRowSkeleton />
  // Nothing to show but my own empty slot: hide the row ("Share a note" lives in the new-message menu)
  if (!mine && others.length === 0) return null

  return (
    <ul
      className="mt-3 scrollbar-none flex items-end gap-1 overflow-x-auto px-3 pt-1 pb-1"
      aria-label={t({ en: "Notes", km: "កំណត់ចំណាំ" })}
    >
      <li className="shrink-0">
        <MyNote note={mine} avatarUrl={me?.avatarUrl ?? null} myName={me?.displayName} />
      </li>
      {others.map((n, i) => (
        <li
          key={n.user.id}
          className={firstLoad ? "shrink-0 animate-enter stagger" : "shrink-0"}
          style={staggerStyle(i + 1, firstLoad)}
        >
          <NoteItem note={n} />
        </li>
      ))}
    </ul>
  )
}

function NoteBubble({ text, muted, className }: { text: string; muted?: boolean; className?: string }) {
  const km = hasKhmer(text)
  return (
    <span
      lang={km ? "km" : undefined}
      className={cn(
        "relative mb-1.5 block w-full rounded-[14px] border border-line bg-surface px-2.5 py-1.5 text-center shadow-xs",
        km ? "font-khmer text-[12px] leading-[1.7]" : "text-caption leading-snug",
        muted ? "text-faint" : "text-foreground",
        // little tail towards the avatar
        "after:absolute after:-bottom-[5px] after:left-1/2 after:size-2.5 after:-translate-x-1/2 after:rotate-45 after:border-r after:border-b after:border-line after:bg-surface",
      )}
    >
      {/* The clamp sits on the inner span: padding on the clamped box would let a 4th line peek through */}
      <span className={cn("line-clamp-3 break-words whitespace-normal", className)}>{text}</span>
    </span>
  )
}

function NoteItem({ note }: { note: NoteResponse }) {
  const { t, locale } = useLocale()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex w-[120px] press flex-col items-center rounded-[18px] px-1 pt-1 pb-1 outline-none focus-visible:shadow-focus"
          aria-label={t({
            en: `${note.user.displayName}’s note: ${note.text}`,
            km: `កំណត់ចំណាំរបស់ ${note.user.displayName}៖ ${note.text}`,
          })}
        >
          <NoteBubble text={note.text} />
          <UserAvatar src={note.user.avatarUrl} name={note.user.displayName} alt="" size={60} />
          <span className="mt-1 w-full truncate text-center text-caption">{firstName(note.user.displayName)}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px]" align="start">
        <div className="flex items-center gap-2.5">
          <UserAvatar src={note.user.avatarUrl} name={note.user.displayName} alt="" size={36} />
          <div className="min-w-0">
            <p className="truncate text-title-s">{note.user.displayName}</p>
            <p className="text-caption text-faint">
              <RelativeTime iso={note.createdAt} long />
            </p>
          </div>
        </div>
        <p
          lang={hasKhmer(note.text) ? "km" : undefined}
          className={cn(
            "mt-3 rounded-[14px] bg-subtle px-3 py-2.5 break-words whitespace-pre-wrap",
            hasKhmer(note.text) ? "font-khmer text-km-body" : "text-body-m",
          )}
        >
          {note.text}
        </p>
        <Button asChild size="sm" variant="secondary" className="mt-3 w-full" lang={locale}>
          <Link href={chatWithHref(note.user.id)}>{t({ en: "Reply in chat", km: "ឆ្លើយតបក្នុងការជជែក" })}</Link>
        </Button>
      </PopoverContent>
    </Popover>
  )
}

/** Share / change / delete my note (PUT /me/note, DELETE /me/note), optimistic. Used in the row's
 *  popover and in the "Share a note" dialog of the new-message menu. */
function NoteEditor({ note, onDone }: { note: NoteResponse | undefined; onDone: () => void }) {
  const { t } = useLocale()
  const { mutate } = useSWRConfig()
  const [text, setText] = useState(note?.text ?? "")
  const [busy, setBusy] = useState(false)
  const count = [...text].length

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const value = text.trim()
    if (!value || busy) return
    setBusy(true)
    let prev: NoteResponse[] | undefined
    await optimistic({
      apply: () => {
        void mutate<NoteResponse[]>(
          keys.notes,
          (cur) => {
            prev = cur
            const draft = note ? { ...note, text: value } : null
            return draft ? (cur ?? []).map((n) => (n.isMine ? draft : n)) : cur
          },
          { revalidate: false },
        )
      },
      rollback: () => void mutate(keys.notes, prev, { revalidate: false }),
      request: () => api.me.setNote(value),
      onSuccess: (saved) => {
        void mutate<NoteResponse[]>(keys.notes, (cur) => [saved, ...(cur ?? []).filter((n) => !n.isMine)], {
          revalidate: false,
        })
        onDone()
      },
      failMessage: t({ en: "Couldn’t share your note", km: "មិនអាចចែករំលែកកំណត់ចំណាំបានទេ" }),
    })
    setBusy(false)
  }

  async function remove() {
    let prev: NoteResponse[] | undefined
    await optimistic({
      apply: () => {
        void mutate<NoteResponse[]>(
          keys.notes,
          (cur) => {
            prev = cur
            return (cur ?? []).filter((n) => !n.isMine)
          },
          { revalidate: false },
        )
        setText("")
        onDone()
      },
      rollback: () => void mutate(keys.notes, prev, { revalidate: false }),
      request: () => api.me.deleteNote(),
      failMessage: t({ en: "Couldn’t delete your note", km: "មិនអាចលុបកំណត់ចំណាំបានទេ" }),
    })
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <label className="text-title-s" htmlFor="my-note">
        {t({ en: "Share a note", km: "ចែករំលែកកំណត់ចំណាំ" })}
      </label>
      <textarea
        id="my-note"
        value={text}
        autoFocus
        rows={3}
        lang={hasKhmer(text) ? "km" : undefined}
        onChange={(e) => setText([...e.target.value].slice(0, MAX_NOTE).join(""))}
        placeholder={t({ en: "What’s on your mind?", km: "តើអ្នកកំពុងគិតអ្វី?" })}
        className={cn(
          "w-full resize-none rounded-[14px] border-[1.5px] border-line-default bg-surface px-3 py-2 outline-none focus:border-primary focus:shadow-focus",
          hasKhmer(text) ? "font-khmer text-km-body" : "text-body-m",
        )}
      />
      <p className="-mt-1 flex justify-between text-caption text-faint">
        <span>{t({ en: "Friends see it for 24 hours", km: "មិត្តភក្តិឃើញវា ២៤ ម៉ោង" })}</span>
        <span className={cn("tabular-nums", count >= MAX_NOTE && "text-warning")}>
          {count}/{MAX_NOTE}
        </span>
      </p>
      <div className="flex gap-2">
        {note && (
          <Button
            type="button"
            variant="destructive-soft"
            size="icon"
            className="max-md:size-11"
            onClick={remove}
            aria-label={t({ en: "Delete note", km: "លុបកំណត់ចំណាំ" })}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" className="flex-1 press max-md:h-11" disabled={!text.trim() || busy}>
          {busy && <Loader2 className="animate-spin" />}
          {t({ en: "Share", km: "ចែករំលែក" })}
        </Button>
      </div>
    </form>
  )
}

/** "Share a note" from the new-message menu (the notes row is hidden while it would be empty). */
export function ShareNoteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useLocale()
  const { data } = useApi(open ? keys.notes : null, () => api.notes.feed())
  const mine = data?.find((n) => n.isMine)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t({ en: "Your note", km: "កំណត់ចំណាំអ្នក" })}</DialogTitle>
          <DialogDescription>
            {t({ en: "A short note your friends see above your chats.", km: "កំណត់ចំណាំខ្លីដែលមិត្តភក្តិឃើញ។" })}
          </DialogDescription>
        </DialogHeader>
        {open && <NoteEditor key={mine?.text ?? "new"} note={mine} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function MyNote({
  note,
  avatarUrl,
  myName,
}: {
  note: NoteResponse | undefined
  avatarUrl: string | null
  myName?: string
}) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex w-[120px] press flex-col items-center rounded-[18px] px-1 pt-1 pb-1 outline-none focus-visible:shadow-focus"
          aria-label={
            note
              ? t({ en: `Your note: ${note.text}`, km: `កំណត់ចំណាំរបស់អ្នក៖ ${note.text}` })
              : t({ en: "Share a note", km: "ចែករំលែកកំណត់ចំណាំ" })
          }
        >
          <NoteBubble
            text={note?.text ?? t({ en: "Share a note", km: "ចែករំលែកកំណត់ចំណាំ" })}
            muted={!note}
            // Placeholder stays on one line; real notes wrap to 3 lines (+ popover for the rest)
            className={note ? undefined : "line-clamp-1"}
          />
          <span className="relative">
            <UserAvatar src={avatarUrl} name={myName} alt="" size={60} />
            {!note && (
              <span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
                <Plus className="size-3" strokeWidth={3} />
              </span>
            )}
          </span>
          <span className="mt-1 w-full truncate text-center text-caption text-muted-foreground">
            {t({ en: "Your note", km: "កំណត់ចំណាំអ្នក" })}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px]" align="start">
        {open && <NoteEditor note={note} onDone={() => setOpen(false)} />}
      </PopoverContent>
    </Popover>
  )
}
