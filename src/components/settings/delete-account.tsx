"use client"

/**
 * Delete account: POST /me/deletion-request {reason} → { deleteAfter } (30-day grace), cancel with
 * DELETE /me/deletion-request. `me.deleteAfter` drives the scheduled banner (also shown on Account).
 */
import { useState } from "react"
import { toast } from "sonner"
import { CalendarClock, Loader2, PauseCircle, TriangleAlert, Undo2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage } from "@/lib/api"
import { longDate } from "@/lib/format"
import { useMe, useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

import { SettingsPage } from "./settings-ui"
import { daysUntil } from "./settings-utils"

const fmtDate = (iso: string, locale: "en" | "km") => longDate(iso, locale)

/** "Your account will be deleted on …" with Cancel — shown wherever me.deleteAfter is set. */
export function DeletionBanner() {
  const { t, locale } = useLocale()
  const me = useMe()
  const { setMe } = useSession()
  const [busy, setBusy] = useState(false)
  if (!me.deleteAfter) return null
  const days = daysUntil(me.deleteAfter)
  return (
    <section
      role="status"
      lang={locale}
      className="flex animate-scale-in flex-wrap items-center gap-3 rounded-[24px] border border-danger/30 bg-danger-soft p-4"
    >
      <CalendarClock className="size-5 shrink-0 text-danger" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-body-m">
        <strong className="block text-title-s text-danger">
          {t({
            en: `Your account will be deleted on ${fmtDate(me.deleteAfter, "en")}`,
            km: `គណនីរបស់អ្នកនឹងត្រូវលុបនៅ ${fmtDate(me.deleteAfter, "km")}`,
          })}
        </strong>
        <span className="text-muted-foreground">
          {t({
            en: `${days} ${days === 1 ? "day" : "days"} left to change your mind.`,
            km: `នៅសល់ ${days} ថ្ងៃ ដើម្បីប្តូរចិត្ត។`,
          })}
        </span>
      </p>
      <Button
        variant="outline"
        className="press"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await api.me.cancelDeletion()
            setMe({ ...me, deleteAfter: null })
            toast.success(t({ en: "Deletion cancelled. Welcome back!", km: "បានបោះបង់ការលុប។ សូមស្វាគមន៍ការត្រឡប់មកវិញ!" }))
          } catch (e) {
            toast.error(errorMessage(e, locale))
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? <Loader2 className="animate-spin" /> : <Undo2 />} {t({ en: "Keep my account", km: "រក្សាគណនីរបស់ខ្ញុំ" })}
      </Button>
    </section>
  )
}

export function DeleteAccount() {
  const { t, locale } = useLocale()
  const me = useMe()
  const { setMe } = useSession()
  const [confirm, setConfirm] = useState("")
  const [reason, setReason] = useState("")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const word = locale === "km" ? "លុប" : "DELETE"

  return (
    <SettingsPage title={{ en: "Delete account", km: "លុបគណនី" }}>
      <DeletionBanner />
      {!me.deleteAfter && (
        <>
          <section className="rounded-[24px] border border-line bg-surface p-5" lang={locale}>
            <h2 className="text-title-m">{t({ en: "Before you go", km: "មុនពេលអ្នកចាកចេញ" })}</h2>
            <ul className="mt-3 flex flex-col gap-3 text-body-m">
              <li className="flex gap-3">
                <PauseCircle className="size-5 shrink-0 text-brand-text" aria-hidden="true" />
                {t({
                  en: "Need a break? You can pause notifications or make your account private instead.",
                  km: "ត្រូវការសម្រាក? អ្នកអាចផ្អាកការជូនដំណឹង ឬធ្វើឲ្យគណនីឯកជនជំនួសវិញ។",
                })}
              </li>
            </ul>
          </section>
          <section className="rounded-[24px] border border-danger/30 bg-danger-soft p-5" lang={locale}>
            <h2 className="flex items-center gap-2 text-title-m text-danger">
              <TriangleAlert className="size-5" aria-hidden="true" /> {t({ en: "Delete account", km: "លុបគណនី" })}
            </h2>
            <p className="mt-1 text-body-s text-muted-foreground">
              {t({
                en: "This deletes your profile, posts, clips, messages and Sneh profile after 30 days. You can cancel any time in those 30 days.",
                km: "វានឹងលុបប្រវត្តិរូប ការបង្ហោះ ក្លីប សារ និងប្រវត្តិរូបស្នេហ៍ បន្ទាប់ពី ៣០ ថ្ងៃ។ អ្នកអាចបោះបង់បានគ្រប់ពេលក្នុងរយៈពេល ៣០ ថ្ងៃនោះ។",
              })}
            </p>
            <Dialog
              open={open}
              onOpenChange={(o) => {
                if (busy) return
                setOpen(o)
                if (!o) setConfirm("")
              }}
            >
              <DialogTrigger asChild>
                <Button variant="destructive" className="mt-4 press">
                  {t({ en: "Delete my account", km: "លុបគណនីរបស់ខ្ញុំ" })}
                </Button>
              </DialogTrigger>
              <DialogContent size="sm" lang={locale}>
                <DialogHeader>
                  <DialogTitle>{t({ en: "Delete your account?", km: "លុបគណនីរបស់អ្នក?" })}</DialogTitle>
                  <DialogDescription>
                    {t({
                      en: "You have 30 days to change your mind.",
                      km: "អ្នកមាន ៣០ ថ្ងៃដើម្បីប្តូរចិត្ត។",
                    })}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                  <label htmlFor="confirm-delete" className="text-label-m">
                    {t({ en: "Type", km: "វាយ" })} <strong className="text-danger">{word}</strong>{" "}
                    {t({ en: "to confirm", km: "ដើម្បីបញ្ជាក់" })}
                  </label>
                  <input
                    id="confirm-delete"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="h-12 rounded-md border border-line bg-subtle px-4 text-body-l outline-none placeholder:text-faint focus-visible:border-danger focus-visible:bg-surface focus-visible:shadow-[0_0_0_4px_rgb(220_38_38/0.15)]"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={word}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="delete-reason" className="text-label-m">
                    {t({ en: "Why are you leaving? (optional)", km: "ហេតុអ្វីអ្នកចាកចេញ? (ស្រេចចិត្ត)" })}
                  </label>
                  <Textarea
                    id="delete-reason"
                    value={reason}
                    maxLength={200}
                    onChange={(e) => setReason(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" className="press" disabled={busy} onClick={() => setOpen(false)}>
                    {t({ en: "Cancel", km: "បោះបង់" })}
                  </Button>
                  <Button
                    variant="destructive"
                    className="press"
                    disabled={confirm.trim() !== word || busy}
                    onClick={async () => {
                      setBusy(true)
                      try {
                        const res = await api.me.requestDeletion(reason.trim() || undefined)
                        setMe({ ...me, deleteAfter: res.deleteAfter })
                        setOpen(false)
                        toast(
                          t({
                            en: `Your account will be deleted on ${fmtDate(res.deleteAfter, "en")}`,
                            km: `គណនីរបស់អ្នកនឹងត្រូវលុបនៅ ${fmtDate(res.deleteAfter, "km")}`,
                          }),
                        )
                      } catch (e) {
                        toast.error(errorMessage(e, locale))
                      } finally {
                        setBusy(false)
                      }
                    }}
                  >
                    {busy && <Loader2 className="animate-spin" />} {t({ en: "Delete account", km: "លុបគណនី" })}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </>
      )}
    </SettingsPage>
  )
}
