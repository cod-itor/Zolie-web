"use client"

/** Search inside one chat (GET /conversations/{id}/messages/search); a result jumps to the message. */
import { useEffect, useState } from "react"
import { Loader2, Search, X } from "lucide-react"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { MessageResponse } from "@/types/api"

export function ChatSearch({
  conversationId,
  onPick,
  onClose,
}: {
  conversationId: string
  onPick: (m: MessageResponse) => void
  onClose: () => void
}) {
  const { t } = useLocale()
  const [q, setQ] = useState("")
  const [query, setQuery] = useState("")
  useEffect(() => {
    const id = setTimeout(() => setQuery(q.trim()), 300)
    return () => clearTimeout(id)
  }, [q])
  const list = useCursorList(query ? ["chat-search", conversationId, query] : null, (cursor) =>
    api.conversations.searchMessages(conversationId, query, { cursor, limit: 20 }),
  )

  return (
    <div className="relative z-20 shrink-0 animate-fade-in border-b border-line bg-surface px-3 py-2 md:px-5">
      <div className="flex items-center gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-subtle px-3.5 focus-within:shadow-focus">
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t({ en: "Search in this chat", km: "ស្វែងរកក្នុងការជជែកនេះ" })}</span>
          <input
            autoFocus
            value={q}
            maxLength={100}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
            placeholder={t({ en: "Search in this chat", km: "ស្វែងរកក្នុងការជជែកនេះ" })}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none placeholder:text-faint"
          />
          {list.isValidating && query && <Loader2 className="size-4 animate-spin text-faint" />}
        </label>
        <Button
          variant="ghost"
          size="icon"
          className="max-md:size-11"
          aria-label={t({ en: "Close search", km: "បិទការស្វែងរក" })}
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      {query && (
        <div className="absolute inset-x-0 top-full max-h-[50vh] overflow-y-auto border-b border-line bg-surface px-2 pb-2 shadow-lg">
          {list.isLoading ? (
            <p className="flex justify-center py-6">
              <Loader2 className="size-5 animate-spin text-faint" />
            </p>
          ) : list.error && list.items.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
          ) : list.items.length === 0 ? (
            <p className="px-3 py-6 text-center text-body-s text-faint">
              {t({ en: "No messages found.", km: "រកមិនឃើញសារទេ។" })}
            </p>
          ) : (
            <ul>
              {list.items.map((m) => {
                const km = hasKhmer(m.text ?? "")
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onPick(m)}
                      className="flex w-full flex-col items-start gap-0.5 rounded-[14px] px-3 py-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
                    >
                      <span className="flex w-full items-center gap-2 text-caption text-faint">
                        <span className="truncate">{m.sender?.displayName}</span>
                        <RelativeTime iso={m.createdAt} className="ml-auto shrink-0" />
                      </span>
                      <span
                        lang={km ? "km" : undefined}
                        className={cn("line-clamp-2", km ? "font-khmer text-km-small" : "text-body-s")}
                      >
                        {m.text}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <ListFooter list={list} />
        </div>
      )}
    </div>
  )
}
