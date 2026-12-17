"use client"

/** /messages/new?user=<userId>: POST /conversations {userId} → replace with /messages/{id}. */
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Loader2, MessageSquareOff } from "lucide-react"
import { toast } from "sonner"
import { useSWRConfig } from "swr"

import { EmptyState } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { keys } from "@/lib/api/keys"
import { useLocale } from "@/lib/i18n/locale"
import type { UserSummaryResponse } from "@/types/api"

import { SuggestedPeople, UserPicker } from "./user-picker"

export function OpenChat() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const userId = useSearchParams().get("user")
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    if (!userId) return
    let alive = true
    api.conversations
      .open(userId)
      .then((c) => {
        if (!alive) return
        void mutate(keys.conversation(c.id), c, { revalidate: false })
        router.replace(`/messages/${c.id}`)
      })
      .catch((e) => alive && setError(e))
    return () => {
      alive = false
    }
  }, [userId, router, mutate])

  if (!userId) return <NewChatPanel />
  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          className="animate-fade-in"
          icon={<MessageSquareOff />}
          title={t({ en: "Couldn’t open this chat", km: "មិនអាចបើកការជជែកនេះទេ" })}
          description={
            error ? errorMessage(error, locale) : t({ en: "No one was chosen.", km: "មិនបានជ្រើសនរណាម្នាក់ទេ។" })
          }
          action={
            <Button asChild variant="outline">
              <Link href="/messages">{t({ en: "Back to chats", km: "ត្រឡប់ទៅការជជែក" })}</Link>
            </Button>
          }
        />
      </div>
    )
  }
  return (
    <div className="flex flex-1 items-center justify-center" aria-busy="true">
      <Loader2
        className="size-6 animate-spin text-brand-text"
        aria-label={t({ en: "Opening chat", km: "កំពុងបើកការជជែក" })}
      />
    </div>
  )
}

/** /messages/new with nobody chosen yet: search people, or pick a recent chat / someone you follow. */
/** Search people + recent chats / people you follow; picking one opens (or creates) the 1:1 chat. */
export function StartChat({ autoFocus = true }: { autoFocus?: boolean }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [busy, setBusy] = useState(false)

  async function start(u: UserSummaryResponse) {
    if (busy) return
    setBusy(true)
    try {
      const c = await api.conversations.open(u.id)
      void mutate(keys.conversation(c.id), c, { revalidate: false })
      router.replace(`/messages/${c.id}`)
    } catch (e) {
      toast.error(t({ en: "Couldn’t start this chat", km: "មិនអាចចាប់ផ្តើមការជជែកនេះទេ" }), {
        description: errorMessage(e, locale),
      })
      setBusy(false)
    }
  }

  return (
    <div className="relative">
      <UserPicker selected={[]} onToggle={start} autoFocus={autoFocus} idle={<SuggestedPeople onPick={start} />} />
      {busy && (
        <div className="absolute inset-0 flex animate-fade-in items-center justify-center bg-background/60">
          <Loader2 className="size-6 animate-spin text-brand-text" />
        </div>
      )}
    </div>
  )
}

function NewChatPanel() {
  const { t } = useLocale()
  return (
    <div className="flex h-dvh min-w-0 flex-1 flex-col">
      <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-5 md:pr-16">
        <Link
          href="/messages"
          aria-label={t({ en: "Back to chats", km: "ត្រឡប់ទៅការជជែក" })}
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle lg:hidden"
        >
          <ArrowLeft className="size-6" />
        </Link>
        <h1 className="text-title-l">{t({ en: "New message", km: "សារថ្មី" })}</h1>
      </header>
      <div className="mx-auto w-full max-w-[560px] flex-1 animate-fade-in p-4 md:p-6">
        <StartChat />
      </div>
    </div>
  )
}
