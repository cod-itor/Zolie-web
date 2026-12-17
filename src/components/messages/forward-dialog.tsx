"use client"

/** Forward a message to up to 5 chats (POST /messages/{id}/forward). */
import { useEffect, useState } from "react"
import { Check, Forward, Loader2, Search } from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useCursorList } from "@/lib/api/hooks"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { MessageResponse } from "@/types/api"

import { applyMessage } from "./chat-live"
import { conversationTitle } from "./chat-utils"
import { ConversationAvatar } from "./conversation-list"
import { ConversationRowsSkeleton } from "./page-skeletons"

const MAX = 5

export function ForwardDialog({
  message,
  onOpenChange,
}: {
  message: MessageResponse | null
  onOpenChange: (open: boolean) => void
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { mutate, cache } = useSWRConfig()
  const [q, setQ] = useState("")
  const [query, setQuery] = useState("")
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300)
    return () => clearTimeout(id)
  }, [q])
  const open = !!message
  const list = useCursorList(open ? ["forward-targets", query] : null, (cursor) =>
    api.conversations.list("inbox", { cursor, limit: 20, ...(query ? { q: query } : {}) }),
  )
  const targets = list.items.filter((c) => c.id !== message?.conversationId)

  function close(o: boolean) {
    onOpenChange(o)
    if (!o) {
      setPicked([])
      setQ("")
    }
  }

  async function send() {
    if (!message || picked.length === 0) return
    setBusy(true)
    try {
      const sent = await api.messages.forward(message.id, picked)
      for (const m of sent) void applyMessage({ mutate, cache, meId: me?.id }, m)
      toast.success(
        t({
          en: picked.length === 1 ? "Forwarded" : `Forwarded to ${picked.length} chats`,
          km: `បានបញ្ជូនបន្តទៅ ${picked.length}`,
        }),
      )
      close(false)
    } catch (e) {
      toast.error(t({ en: "Couldn’t forward", km: "មិនអាចបញ្ជូនបន្តបានទេ" }), { description: errorMessage(e, locale) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{t({ en: "Forward to", km: "បញ្ជូនបន្តទៅ" })}</DialogTitle>
          <DialogDescription>
            {t({ en: `Pick up to ${MAX} chats.`, km: `ជ្រើសរើសរហូតដល់ ${MAX} ការជជែក។` })}
          </DialogDescription>
        </DialogHeader>
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
          <Search className="size-5 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t({ en: "Search chats", km: "ស្វែងរកការជជែក" })}</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t({ en: "Search chats", km: "ស្វែងរកការជជែក" })}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
          />
        </label>
        <div className="-mx-2 max-h-[46dvh] min-h-[160px] overflow-y-auto px-2">
          {list.isLoading ? (
            <ConversationRowsSkeleton count={4} />
          ) : list.error && targets.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
          ) : targets.length === 0 ? (
            <p className="px-2 py-8 text-center text-body-s text-faint">
              {t({ en: "No chats found.", km: "រកមិនឃើញការជជែកទេ។" })}
            </p>
          ) : (
            <ul>
              {targets.map((c) => {
                const on = picked.includes(c.id)
                const full = !on && picked.length >= MAX
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      disabled={full}
                      aria-pressed={on}
                      onClick={() => setPicked((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                      className="flex w-full items-center gap-3 rounded-[16px] px-2 py-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus disabled:opacity-50 max-md:min-h-14"
                    >
                      <ConversationAvatar c={c} size={44} />
                      <span className="min-w-0 flex-1 truncate text-title-s">{conversationTitle(c)}</span>
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full border-2 transition-colors duration-micro",
                          on ? "border-primary bg-primary text-white" : "border-line-default",
                        )}
                      >
                        {on && <Check className="size-3.5 animate-pop" strokeWidth={3} />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {!list.isLoading && <ListFooter list={list} skeleton={<ConversationRowsSkeleton count={1} />} />}
        </div>
        <DialogFooter>
          <Button className="press max-md:h-11" disabled={picked.length === 0 || busy} onClick={() => void send()}>
            {busy ? <Loader2 className="animate-spin" /> : <Forward />}
            {t({
              en: `Send${picked.length ? ` · ${picked.length}` : ""}`,
              km: `ផ្ញើ${picked.length ? ` · ${picked.length}` : ""}`,
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
