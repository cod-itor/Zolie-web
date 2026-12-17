"use client"

/**
 * Shown at the top of every signed-in screen while an account deletion is scheduled (me.deleteAfter):
 * "Your account will be deleted on … · Keep my account" → DELETE /me/deletion-request.
 */
import { useState } from "react"
import Link from "next/link"
import { CalendarX2, Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useSession } from "@/lib/auth/session"
import { longDate } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

export function DeletionBanner() {
  const { me, setMe } = useSession()
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  if (!me?.deleteAfter) return null
  const when = longDate(me.deleteAfter, locale)

  return (
    <div
      role="status"
      className="sticky top-0 z-30 flex animate-slide-up flex-wrap items-center gap-x-3 gap-y-2 border-b border-danger/20 bg-danger-soft px-4 py-2.5 text-body-s text-danger md:px-6"
    >
      <CalendarX2 className="size-4 shrink-0" aria-hidden="true" />
      <p lang={locale} className="min-w-0 flex-1">
        {t({
          en: `Your account will be deleted on ${when}.`,
          km: `គណនីរបស់អ្នកនឹងត្រូវលុបនៅ ${when}។`,
        })}{" "}
        <Link href="/settings/delete" className="underline underline-offset-2 hover:no-underline">
          {t({ en: "Details", km: "ព័ត៌មានលម្អិត" })}
        </Link>
      </p>
      <Button
        size="sm"
        variant="outline"
        className="press border-danger/30 bg-surface text-danger hover:bg-surface/80"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await api.me.cancelDeletion()
            setMe({ ...me, deleteAfter: null })
            toast.success(t({ en: "Your account will stay. Welcome back!", km: "គណនីរបស់អ្នកនឹងនៅដដែល។ សូមស្វាគមន៍!" }))
          } catch (e) {
            toast.error(errorMessage(e, locale))
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? <Loader2 className="animate-spin" /> : null}
        {t({ en: "Keep my account", km: "រក្សាគណនីរបស់ខ្ញុំ" })}
      </Button>
    </div>
  )
}
