"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Ban, Loader2, PauseCircle, RotateCw } from "lucide-react"
import { toast } from "sonner"

import { UserAvatar } from "@/components/shared/user-avatar"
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
import { accountAction } from "@/lib/api/mutations"
import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"
import { shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { AdminAccount } from "@/types/api"

import { ReasonBadge } from "./reason-badge"

const DOT: Record<AdminAccount["history"][number]["action"], string> = {
  suspend: "bg-[#dc2626]",
  remove: "bg-[#dc2626]",
  warn: "bg-[#f59e0b]",
  unsuspend: "bg-[#16a34a]",
  created: "bg-line-strong",
}

const longDate = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 7 * 3_600_000)
  return `${shortDate(iso)} ${d.getUTCFullYear()}`
}

/** Account review (Figma: Admin · Account review). */
export function AccountReview({ account: initial }: { account: AdminAccount }) {
  const [account, setAccount] = useState(initial)
  const [busy, setBusy] = useState<null | "status" | "sneh">(null)
  const [confirmSneh, setConfirmSneh] = useState(false)
  const a = account
  const suspended = a.status === "SUSPENDED"
  const pending = a.reports.filter((r) => r.status === "pending").length
  const prevActions = a.history.filter((h) => h.action !== "created").length

  function log(action: AdminAccount["history"][number]["action"], note: string) {
    const at = new Date(USE_MOCKS ? DEMO_NOW : Date.now()).toISOString()
    return [{ id: `h${a.history.length + 1}`, action, at, note, by: "mod.sokha" }, ...a.history]
  }

  async function toggleSuspend() {
    setBusy("status")
    try {
      await accountAction(a.id, suspended ? "UNSUSPEND" : "SUSPEND")
      setAccount({
        ...a,
        status: suspended ? "ACTIVE" : "SUSPENDED",
        suspendedUntil: suspended
          ? undefined
          : new Date((USE_MOCKS ? DEMO_NOW : Date.now()) + 7 * 86_400_000).toISOString(),
        history: log(suspended ? "unsuspend" : "suspend", suspended ? "Lifted early" : "Paused for 7 days"),
      })
      toast.success(
        suspended ? `@${a.user.username} can use Zolie again` : `@${a.user.username} is suspended for 7 days`,
      )
    } catch {
      toast.error("Couldn’t update the account. Try again.")
    } finally {
      setBusy(null)
    }
  }

  async function removeFromSneh() {
    setBusy("sneh")
    try {
      await accountAction(a.id, "SNEH_REMOVE")
      setAccount({
        ...a,
        snehProfiles: 0,
        history: log("remove", "Removed from Sneh — can’t create a new Sneh profile"),
      })
      setConfirmSneh(false)
      toast.success(`Removed @${a.user.username} from Sneh`)
    } catch {
      toast.error("Couldn’t remove the Sneh profile. Try again.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <Link
        href="/admin/reports"
        className="mb-4 inline-flex items-center gap-1.5 rounded-full text-label-m text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Report queue
      </Link>

      {/* Header */}
      <section className="flex flex-col gap-5 rounded-[24px] border border-line bg-surface p-5 md:flex-row md:items-center">
        <UserAvatar src={a.user.avatarUrl} alt="" size={80} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-h2 break-all text-foreground">@{a.user.username}</h1>
            {suspended && a.suspendedUntil && (
              <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-label-s text-warning">
                suspended until {shortDate(a.suspendedUntil)}
              </span>
            )}
            {a.status === "ACTIVE" && (
              <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-label-s text-success">active</span>
            )}
          </div>
          <p className="mt-1 text-body-s text-muted-foreground">
            Display name: {a.user.displayName} · email {a.email} · role {a.role.toLowerCase()} · age group {a.ageGroup}{" "}
            · joined {longDate(a.joinedAt)}
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-2 text-caption text-muted-foreground">
            {[
              [a.reports.length, a.reports.length === 1 ? "report against" : "reports against"],
              [a.snehProfiles, a.snehProfiles === 1 ? "Sneh profile" : "Sneh profiles"],
              [prevActions, prevActions === 1 ? "previous action" : "previous actions"],
            ].map(([n, label]) => (
              <li key={label} className="rounded-full bg-subtle px-2.5 py-1">
                <b className="font-semibold text-foreground">{n}</b> {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 md:w-[200px] md:flex-col">
          <Button
            variant={suspended ? "secondary" : "outline"}
            onClick={() => void toggleSuspend()}
            disabled={!!busy}
            className="flex-1 md:flex-none"
          >
            {busy === "status" ? <Loader2 className="animate-spin" /> : suspended ? <RotateCw /> : <PauseCircle />}
            {suspended ? "Unsuspend" : "Suspend 7 days"}
          </Button>
          {a.snehProfiles > 0 && (
            <Button
              variant="destructive"
              onClick={() => setConfirmSneh(true)}
              disabled={!!busy}
              className="flex-1 md:flex-none"
            >
              <Ban /> Remove from Sneh
            </Button>
          )}
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <section aria-labelledby="acc-reports" className="rounded-[24px] border border-line bg-surface p-4 md:p-5">
          <h2 id="acc-reports" className="mb-3 text-title-l text-foreground">
            Reports against this account <span className="text-body-m text-faint">· {pending} pending</span>
          </h2>
          <ul className="flex flex-col gap-2">
            {a.reports.map((r) => (
              <li key={r.id} className="flex min-h-11 items-center gap-3 rounded-[12px] bg-subtle px-3 py-2">
                <ReasonBadge
                  reason={r.reason}
                  className={cn(r.reason === "FAKE_PROFILE" || r.reason === "SPAM" ? "bg-surface" : "")}
                />
                <span className="min-w-0 flex-1 text-body-m text-foreground">{r.summary}</span>
                <span
                  className={cn(
                    "shrink-0 text-caption",
                    r.status === "pending" ? "font-semibold text-warning" : "text-faint",
                  )}
                >
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="acc-history" className="rounded-[24px] border border-line bg-surface p-4 md:p-5">
          <h2 id="acc-history" className="mb-3 text-title-l text-foreground">
            Action history
          </h2>
          <ol className="flex flex-col gap-4">
            {a.history.map((h) => (
              <li key={h.id} className="flex gap-3">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[h.action])} aria-hidden="true" />
                <div>
                  <p className="text-title-s text-foreground">
                    {h.action} · {shortDate(h.at)}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {h.note} · by @{h.by}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <Dialog open={confirmSneh} onOpenChange={setConfirmSneh}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove @{a.user.username} from Sneh?</DialogTitle>
            <DialogDescription>
              Their Sneh profile, matches and intros are deleted, and they can’t make a new one. Their regular Zolie
              account stays as it is.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => void removeFromSneh()} disabled={busy === "sneh"}>
              {busy === "sneh" && <Loader2 className="animate-spin" />}
              Remove from Sneh
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
