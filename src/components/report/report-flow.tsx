"use client"

import { useId, useState } from "react"
import { ArrowLeft, ArrowRight, Check, Flag, Loader2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { submitReport } from "@/lib/api/mutations"
import { cn } from "@/lib/utils"

export type ReportTargetType = "post" | "clip" | "comment" | "message" | "account" | "event" | "bug"

export interface ReportTarget {
  type: ReportTargetType
  id?: string
  /** Name of the person who owns the thing being reported, e.g. "Dara" */
  ownerName?: string
}

const SAFETY_REASONS = [
  ["SPAM", "Spam"],
  ["HARASSMENT", "Harassment or bullying"],
  ["NUDITY", "Nudity or sexual content"],
  ["VIOLENCE", "Violence"],
  ["HATE", "Hate speech"],
  ["UNDERAGE", "Someone under 18"],
  ["SCAM", "Scam or fraud"],
  ["FAKE_PROFILE", "Fake profile"],
  ["FALSE_INFO", "False information"],
  ["ILLEGAL_GOODS", "Selling illegal goods"],
  ["OTHER", "Something else"],
] as const

const BUG_REASONS = [
  ["BROKEN", "Something isn’t working"],
  ["SLOW", "A page is slow or won’t load"],
  ["WRONG_INFO", "Something shows the wrong info"],
  ["ACCOUNT", "Problem with my account or login"],
  ["OTHER", "Something else"],
] as const

const TITLES: Record<ReportTargetType, string> = {
  post: "Report post",
  clip: "Report clip",
  comment: "Report comment",
  message: "Report message",
  account: "Report account",
  event: "Report event",
  bug: "Report a problem",
}

const MAX = 500

type Step = "reason" | "details" | "sent"

/**
 * The 3-step report flow (Figma: Report · Reason / Details / Sent).
 * Used inside <ReportDialog> and on the /report page.
 */
export function ReportFlow({
  target,
  onClose,
  inDialog = false,
}: {
  target: ReportTarget
  onClose: () => void
  inDialog?: boolean
}) {
  const isBug = target.type === "bug"
  const reasons = isBug ? BUG_REASONS : SAFETY_REASONS
  const [step, setStep] = useState<Step>("reason")
  const [reason, setReason] = useState<string>("")
  const [details, setDetails] = useState("")
  const [block, setBlock] = useState(!isBug && target.type !== "event")
  const [sending, setSending] = useState(false)
  const ids = useId()
  const reasonLabel = reasons.find(([value]) => value === reason)?.[1] ?? ""
  const owner = target.ownerName

  async function send() {
    setSending(true)
    try {
      await submitReport({
        targetType: target.type.toUpperCase(),
        targetId: target.id,
        reason,
        details: details.trim(),
        block,
      })
      setStep("sent")
    } catch {
      toast.error("Couldn’t send your report. Try again.")
    } finally {
      setSending(false)
    }
  }

  const title =
    step === "reason" ? TITLES[target.type] : step === "details" ? "Tell us more" : isBug ? "Thanks" : "Report sent"
  const Title = inDialog ? DialogTitle : "h1"
  const Description = inDialog ? DialogDescription : "p"

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4 sm:px-6">
        {step === "details" && (
          <Button variant="ghost" size="icon-sm" className="-ml-2" aria-label="Back" onClick={() => setStep("reason")}>
            <ArrowLeft />
          </Button>
        )}
        <Title className="flex-1 text-title-l text-foreground">{title}</Title>
        <Button variant="ghost" size="icon-sm" className="-mr-2" aria-label="Close" onClick={onClose}>
          <X />
        </Button>
      </div>

      {step === "reason" && (
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (reason) setStep("details")
          }}
        >
          <div className="min-h-0 overflow-y-auto px-4 pt-4 sm:px-6">
            <Description id={`${ids}-q`} className="mb-3 text-body-m text-muted-foreground">
              {isBug
                ? "What went wrong? A short note helps us fix it faster."
                : `Why are you reporting this?${owner ? ` ${owner} won’t know it was you.` : " They won’t know it was you."}`}
            </Description>
            <RadioGroup value={reason} onValueChange={setReason} aria-labelledby={`${ids}-q`} className="gap-0.5">
              {reasons.map(([value, label]) => (
                <label
                  key={value}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] px-3 text-body-l text-foreground transition-colors",
                    reason === value ? "bg-brand-soft font-semibold" : "hover:bg-subtle",
                  )}
                >
                  <span className="flex-1">{label}</span>
                  <RadioGroupItem
                    value={value}
                    className="size-[22px] border-[1.5px] border-line-strong data-checked:border-primary data-checked:bg-surface [&_[data-slot=radio-group-indicator]]:size-[22px] [&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-primary"
                  />
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex shrink-0 justify-end gap-3 px-4 pt-5 pb-5 sm:px-6 sm:pb-6">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={!reason}>
              Next <ArrowRight />
            </Button>
          </div>
        </form>
      )}

      {step === "details" && (
        <form
          className="flex flex-col gap-4 px-4 pt-4 pb-5 sm:px-6 sm:pb-6"
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-label-m text-muted-foreground">
            <Flag className="size-3.5" aria-hidden="true" /> {reasonLabel}
          </span>
          <div>
            <label htmlFor={`${ids}-details`} className="sr-only">
              Details
            </label>
            <Textarea
              id={`${ids}-details`}
              autoFocus
              value={details}
              maxLength={MAX}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isBug
                  ? "What were you doing when it happened?"
                  : "Anything that helps us understand — what happened, when, links…"
              }
              className="min-h-[120px]"
              aria-describedby={`${ids}-count`}
            />
            <p id={`${ids}-count`} className="mt-2 text-caption text-faint">
              Optional · {details.length} / {MAX}
            </p>
          </div>
          {!isBug && (
            <label className="flex cursor-pointer items-start gap-3 rounded-[16px] bg-subtle p-3.5">
              <Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} className="mt-0.5" />
              <span>
                <span className="block text-title-s text-foreground">
                  {target.type === "event" ? "Also block the host" : "Also block this account"}
                </span>
                <span className="block text-caption text-muted-foreground">
                  They won’t be able to message or find you
                </span>
              </span>
            </label>
          )}
          <div className="flex justify-end pt-1">
            <Button type="submit" size="lg" variant={isBug ? "default" : "destructive"} disabled={sending}>
              {sending ? <Loader2 className="animate-spin" /> : <Flag />}
              {sending ? "Sending…" : isBug ? "Send report" : "Submit report"}
            </Button>
          </div>
        </form>
      )}

      {step === "sent" && (
        <div className="flex flex-col items-center px-6 pt-6 pb-6 text-center" role="status">
          <div className="flex size-[88px] items-center justify-center rounded-full bg-success-soft text-success">
            <Check className="size-9" strokeWidth={1.8} />
          </div>
          <p className="mt-5 text-h3 text-foreground">
            {isBug ? "Thanks for telling us" : "Thanks for keeping Zolie safe"}
          </p>
          <p className="mt-2 max-w-sm text-body-m text-muted-foreground">
            {isBug
              ? "We read every report. If we need more info we’ll message you."
              : "We’ll review it within 24 hours. You can follow the status in Help & safety → Your reports."}
          </p>
          {!isBug && (
            <span className="mt-4 rounded-full bg-subtle px-3 py-1 text-label-m text-muted-foreground">
              Status: in review
            </span>
          )}
          <div className="mt-6 flex w-full justify-end">
            <Button size="lg" onClick={onClose} autoFocus>
              Done
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Report flow in a dialog. Controlled — open it from a menu item or button. */
export function ReportDialog({
  target,
  open,
  onOpenChange,
}: {
  target: ReportTarget
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  // Start from step 1 every time it opens (adjusting state during render, no effect needed)
  const [run, setRun] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setRun((n) => n + 1)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[480px]"
        // Start on the choices, not on the close button
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement | null)
            ?.querySelector<HTMLElement>("[role=radio][tabindex='0'], [role=radio]")
            ?.focus()
        }}
      >
        <ReportFlow key={run} target={target} inDialog onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
