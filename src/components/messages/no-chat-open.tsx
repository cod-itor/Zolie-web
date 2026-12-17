"use client"

/**
 * Desktop right pane with no chat open. With chats: a quiet "Pick a chat". With none yet (new user):
 * the ONE empty state of the page — people to message (search + recent / people you follow).
 */
import { MessageSquareText } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useLocale } from "@/lib/i18n/locale"

import { StartChat } from "./open-chat"

export function NoChatOpen() {
  const { t, locale } = useLocale()
  // Same key + fetcher as the inbox column (shared cache, no extra request)
  const inbox = useCursorList(keys.conversations("inbox"), (cursor) =>
    api.conversations.list("inbox", { cursor, limit: 20 }),
  )
  const empty = !inbox.isLoading && !inbox.error && inbox.items.length === 0

  if (empty) {
    return (
      <div className="hidden flex-1 animate-fade-in justify-center overflow-y-auto px-6 pt-16 pb-10 lg:flex">
        <div className="w-full max-w-[480px]">
          <div className="mb-6 flex flex-col items-center text-center">
            <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-text">
              <MessageSquareText className="size-8" />
            </span>
            <h2 lang={locale} className="text-h3">
              {t({ en: "Start a conversation", km: "ចាប់ផ្តើមការសន្ទនា" })}
            </h2>
            <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
              {t({
                en: "Message a friend or someone you follow.",
                km: "ផ្ញើសារទៅមិត្តភក្តិ ឬអ្នកដែលអ្នកតាមដាន។",
              })}
            </p>
          </div>
          <StartChat autoFocus={false} />
        </div>
      </div>
    )
  }

  return (
    <div className="hidden flex-1 animate-fade-in items-center justify-center lg:flex">
      <EmptyState
        icon={<MessageSquareText />}
        title={t({ en: "Pick a chat", km: "ជ្រើសរើសការជជែក" })}
        description={t({
          en: "Choose a conversation on the left or start a new one.",
          km: "ជ្រើសរើសការសន្ទនានៅខាងឆ្វេង ឬចាប់ផ្តើមថ្មី។",
        })}
      />
    </div>
  )
}
