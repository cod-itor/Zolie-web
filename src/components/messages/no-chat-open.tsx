"use client"

import { MessageSquareText } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { useLocale } from "@/lib/i18n/locale"

/** Desktop right pane with no chat open: a quiet illustration (the CTA lives in the list header). */
export function NoChatOpen() {
  const { t } = useLocale()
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
