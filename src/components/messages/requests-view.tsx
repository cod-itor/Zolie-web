"use client"

/** Message requests (GET /conversations?folder=requests): accept, delete (clear for me) or block. */
import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Inbox, Loader2, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { hasKhmer } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ConversationResponse } from "@/types/api"

import { distributeConversation } from "./chat-live"
import { conversationTitle, previewText } from "./chat-utils"
import { ConversationAvatar, prefetchThread } from "./conversation-list"

export function RequestsView() {
  const { t } = useLocale()
  const list = useCursorList(keys.conversations("requests"), (cursor) =>
    api.conversations.list("requests", { cursor, limit: 20 }),
  )
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  return (
    <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-y-auto">
      <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-5">
        <Link
          href="/messages"
          aria-label={t({ en: "Back", km: "ថយក្រោយ" })}
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle lg:hidden"
        >
          <ArrowLeft className="size-6" />
        </Link>
        <h1 className="text-title-l">
          {t({ en: "Message requests", km: "សំណើសារ" })}
          {list.items.length > 0 && ` · ${list.items.length}${list.hasMore ? "+" : ""}`}
        </h1>
      </header>
      <div className="mx-auto w-full max-w-[640px] p-5">
        <p className="flex items-start gap-3 rounded-[18px] bg-brand-soft p-4 text-body-s text-on-soft">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          {t({
            en: "These are from people you don’t follow. They can’t see that you’ve read their message until you accept.",
            km: "ទាំងនេះមកពីមនុស្សដែលអ្នកមិនតាមដាន។ គេមិនអាចដឹងថាអ្នកបានអានសាររបស់គេទេ រហូតដល់អ្នកទទួល។",
          })}
        </p>
        {list.isLoading ? (
          <div className="mt-4 flex flex-col gap-3" aria-busy="true">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-[150px] rounded-[20px]" />
            ))}
          </div>
        ) : list.error && list.items.length === 0 ? (
          <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
        ) : list.items.length === 0 ? (
          <EmptyState
            className="animate-fade-in"
            icon={<Inbox />}
            title={t({ en: "No requests", km: "គ្មានសំណើ" })}
            description={t({ en: "You’re all caught up.", km: "អ្នកបានមើលទាំងអស់ហើយ។" })}
          />
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {list.items.map((c, i) => (
              <RequestCard
                key={c.id}
                c={c}
                style={staggerStyle(i, firstLoad)}
                onDone={() => list.update((items) => items.filter((x) => x.id !== c.id))}
              />
            ))}
          </ul>
        )}
        <ListFooter list={list} />
      </div>
    </div>
  )
}

function RequestCard({
  c,
  style,
  onDone,
}: {
  c: ConversationResponse
  style?: React.CSSProperties
  onDone: () => void
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { mutate, cache } = useSWRConfig()
  const [busy, setBusy] = useState<null | "accept" | "delete" | "block">(null)
  const [leaving, setLeaving] = useState(false)
  const name = conversationTitle(c)
  const preview = t(previewText(c.lastMessage, me?.id, c.type === "group"))

  async function run(kind: "accept" | "delete" | "block") {
    setBusy(kind)
    try {
      if (kind === "accept") {
        await api.conversations.accept(c.id)
        distributeConversation({ mutate, cache }, { ...c, isRequest: false })
        toast.success(t({ en: `You can now chat with ${name}`, km: `ឥឡូវអ្នកអាចជជែកជាមួយ ${name}` }))
      } else if (kind === "block" && c.otherUser) {
        await api.users.block(c.otherUser.id)
      } else {
        await api.conversations.clear(c.id)
      }
      setLeaving(true)
      setTimeout(onDone, 240)
    } catch (e) {
      toast.error(errorMessage(e, locale))
      setBusy(null)
    }
  }

  return (
    <li style={style} data-collapsed={leaving} className={cn("collapsible", style && "animate-enter stagger")}>
      <div className="min-h-0 overflow-hidden">
        <div className="rounded-[20px] border border-line bg-surface p-4">
          <Link
            href={`/messages/${c.id}`}
            onMouseEnter={() => prefetchThread(cache, c.id)}
            onFocus={() => prefetchThread(cache, c.id)}
            className="flex items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
          >
            <ConversationAvatar c={c} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-title-s">{name}</p>
              <p className="text-caption text-faint">
                {c.otherUser && <>@{c.otherUser.username} · </>}
                <RelativeTime iso={c.lastMessageAt ?? c.createdAt} />
              </p>
            </div>
          </Link>
          <p
            lang={hasKhmer(preview) ? "km" : undefined}
            className={cn(
              "mt-3 line-clamp-3 rounded-[14px] bg-subtle px-4 py-2.5 break-words",
              hasKhmer(preview) ? "font-khmer text-km-body" : "text-body-m",
            )}
          >
            {preview}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Button className="press" disabled={!!busy} onClick={() => run("accept")}>
              {busy === "accept" && <Loader2 className="animate-spin" />}
              {t({ en: "Accept", km: "ទទួល" })}
            </Button>
            <Button variant="outline" disabled={!!busy} onClick={() => run("delete")}>
              {busy === "delete" && <Loader2 className="animate-spin" />}
              {t({ en: "Delete", km: "លុប" })}
            </Button>
            <Button variant="destructive-soft" disabled={!!busy || !c.otherUser} onClick={() => run("block")}>
              {busy === "block" && <Loader2 className="animate-spin" />}
              {t({ en: "Block", km: "ប្លុក" })}
            </Button>
          </div>
        </div>
      </div>
    </li>
  )
}
