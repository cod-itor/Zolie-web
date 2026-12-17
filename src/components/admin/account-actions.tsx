"use client"

/**
 * Account-level actions (V9): POST /admin/users/{id}/actions {action, suspendedUntil?, note?}
 * warn · suspend / unsuspend · verify / unverify · force_logout. Each opens a short confirm dialog with
 * a note; the server answers with the updated AdminUserResponse. Red only for the destructive ones.
 */
import { useState } from "react"
import { useSWRConfig } from "swr"
import { BadgeCheck, BadgeX, Loader2, LogOut, PauseCircle, RotateCw, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useInvalidate } from "@/lib/api/hooks"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { AdminUserActionRequest, AdminUserResponse } from "@/types/api"

import { SUSPEND_FOR } from "./report-queue"

type Action = AdminUserActionRequest["action"]

const COPY: Record<Action, { label: Copy; title: Copy; body: Copy; done: Copy; icon: typeof LogOut }> = {
  warn: {
    label: { en: "Warn", km: "ព្រមាន" },
    title: { en: "Send a warning?", km: "ផ្ញើការព្រមាន?" },
    body: { en: "They get a moderation notice. Nothing else changes.", km: "ពួកគេទទួលបានការជូនដំណឹង។ គ្មានអ្វីផ្សេងផ្លាស់ប្តូរទេ។" },
    done: { en: "Warning sent", km: "បានផ្ញើការព្រមាន" },
    icon: TriangleAlert,
  },
  suspend: {
    label: { en: "Suspend", km: "ផ្អាក" },
    title: { en: "Suspend this account?", km: "ផ្អាកគណនីនេះ?" },
    body: {
      en: "They can’t use Zolie until the suspension ends or you lift it.",
      km: "ពួកគេមិនអាចប្រើ Zolie រហូតដល់ការផ្អាកបញ្ចប់ ឬអ្នកលុបវា។",
    },
    done: { en: "Account suspended", km: "បានផ្អាកគណនី" },
    icon: PauseCircle,
  },
  unsuspend: {
    label: { en: "Lift suspension", km: "លុបការផ្អាក" },
    title: { en: "Lift the suspension?", km: "លុបការផ្អាក?" },
    body: { en: "They can use Zolie again right away.", km: "ពួកគេអាចប្រើ Zolie វិញភ្លាមៗ។" },
    done: { en: "Suspension lifted", km: "បានលុបការផ្អាក" },
    icon: RotateCw,
  },
  verify: {
    label: { en: "Verify", km: "ផ្ទៀងផ្ទាត់" },
    title: { en: "Verify this account?", km: "ផ្ទៀងផ្ទាត់គណនីនេះ?" },
    body: { en: "A verified badge shows next to their name.", km: "សញ្ញាផ្ទៀងផ្ទាត់នឹងបង្ហាញក្បែរឈ្មោះ។" },
    done: { en: "Account verified", km: "បានផ្ទៀងផ្ទាត់គណនី" },
    icon: BadgeCheck,
  },
  unverify: {
    label: { en: "Remove verification", km: "ដកការផ្ទៀងផ្ទាត់" },
    title: { en: "Remove the verified badge?", km: "ដកសញ្ញាផ្ទៀងផ្ទាត់?" },
    body: { en: "The badge disappears from their name.", km: "សញ្ញានឹងបាត់ពីឈ្មោះ។" },
    done: { en: "Verification removed", km: "បានដកការផ្ទៀងផ្ទាត់" },
    icon: BadgeX,
  },
  force_logout: {
    label: { en: "Sign out everywhere", km: "ចាកចេញគ្រប់ទីកន្លែង" },
    title: { en: "Sign them out everywhere?", km: "ចាកចេញពីគ្រប់ឧបករណ៍?" },
    body: {
      en: "Every session and device is signed out. They can log in again.",
      km: "គ្រប់វគ្គ និងឧបករណ៍នឹងចាកចេញ។ ពួកគេអាចចូលម្តងទៀតបាន។",
    },
    done: { en: "Signed out everywhere", km: "បានចាកចេញគ្រប់ទីកន្លែង" },
    icon: LogOut,
  },
}

const DESTRUCTIVE: Action[] = ["suspend", "force_logout"]

/** Which actions make sense for this account right now. */
export function availableActions(a: Pick<AdminUserResponse, "status" | "verified" | "role">): Action[] {
  const out: Action[] = ["warn", a.verified ? "unverify" : "verify"]
  if (a.status === "suspended") out.push("unsuspend")
  else if (a.role !== "admin") out.push("suspend")
  out.push("force_logout")
  return out
}

export function AccountActions({
  account,
  onChange,
}: {
  account: AdminUserResponse
  onChange: (a: AdminUserResponse) => void
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const invalidate = useInvalidate()
  const [open, setOpen] = useState<Action | null>(null)
  const [note, setNote] = useState("")
  const [days, setDays] = useState<number | null>(7)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (!open) return
    setBusy(true)
    try {
      const res = await api.admin.actOnUser(account.id, {
        action: open,
        ...(open === "suspend" && days
          ? { suspendedUntil: new Date(Date.now() + days * 86_400_000).toISOString() }
          : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      })
      onChange(res)
      toast.success(t(COPY[open].done), { description: `@${account.username}` })
      void invalidate("admin-users", "admin-actions")
      void mutate(["admin-stats"])
      setOpen(null)
      setNote("")
    } catch (e) {
      toast.error(t({ en: "Couldn’t apply that", km: "មិនអាចអនុវត្តបានទេ" }), { description: errorMessage(e, locale) })
    } finally {
      setBusy(false)
    }
  }

  const current = open ? COPY[open] : null
  return (
    <>
      <div className="flex flex-col gap-2">
        {availableActions(account).map((a) => {
          const c = COPY[a]
          return (
            <Button
              key={a}
              variant={DESTRUCTIVE.includes(a) ? "destructive-soft" : "outline"}
              className="h-11 press justify-start md:h-10"
              lang={locale}
              onClick={() => setOpen(a)}
            >
              <c.icon /> {t(c.label)}
            </Button>
          )
        })}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !busy && !o && setOpen(null)}>
        <DialogContent className="sm:max-w-[440px]">
          {current && open && (
            <>
              <DialogHeader>
                <DialogTitle lang={locale}>{t(current.title)}</DialogTitle>
                <DialogDescription lang={locale}>
                  @{account.username} · {t(current.body)}
                </DialogDescription>
              </DialogHeader>
              {open === "suspend" && (
                <div>
                  <p lang={locale} className="mb-2 text-label-m">
                    {t({ en: "Suspend for", km: "ផ្អាករយៈពេល" })}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SUSPEND_FOR.map((s) => (
                      <Button
                        key={String(s.days)}
                        type="button"
                        size="sm"
                        variant={days === s.days ? "secondary" : "outline"}
                        aria-pressed={days === s.days}
                        onClick={() => setDays(s.days)}
                        lang={locale}
                      >
                        {t(s.label)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label htmlFor="acct-note" lang={locale} className="mb-1.5 block text-label-m">
                  {t({ en: "Note (optional)", km: "កំណត់ចំណាំ (ស្រេចចិត្ត)" })}
                </label>
                <Textarea
                  id="acct-note"
                  value={note}
                  maxLength={500}
                  onChange={(e) => setNote(e.target.value)}
                  className="min-h-[84px] bg-subtle"
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" disabled={busy} lang={locale}>
                    {t({ en: "Cancel", km: "បោះបង់" })}
                  </Button>
                </DialogClose>
                <Button
                  variant={DESTRUCTIVE.includes(open) ? "destructive" : "default"}
                  onClick={() => void submit()}
                  disabled={busy}
                  lang={locale}
                >
                  {busy && <Loader2 className="animate-spin" />}
                  {t(current.label)}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
