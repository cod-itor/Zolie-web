"use client"

/**
 * Report flow (Figma: Report · Reason / Details / Sent) → POST /reports {targetType, targetId, reason, details}.
 *
 *   <ReportDialog target={{ type: "post", id: post.id, label: post.author.displayName }} open={o} onOpenChange={setO} />
 *
 * - ALREADY_REPORTED (409) lands on the "sent" step with an "already reported" note, not an error.
 * - type "user": offers "Also block" → PUT /users/{id}/block after the report is filed.
 * - The bug-report variant (`ReportFlow` with `bug`) has no backend endpoint: it builds a text report
 *   the person can copy and points to Help. See report-page-card.tsx.
 */
import { useId, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check, Copy, Flag, Loader2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage, hasCode } from "@/lib/api"
import { useLocale, type Copy as CopyText } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ReportReason, ReportTargetType } from "@/types/api"

export interface ReportTarget {
  type: ReportTargetType
  id: string
  /** Name of the person who owns the thing being reported, e.g. "Dara" */
  label?: string
}

export const REPORT_REASONS: { value: ReportReason; label: CopyText }[] = [
  { value: "spam", label: { en: "Spam", km: "សារឥតបានការ" } },
  { value: "harassment", label: { en: "Harassment or bullying", km: "ការយាយី ឬការគំរាមកំហែង" } },
  { value: "nudity", label: { en: "Nudity or sexual content", km: "អាក្រាតកាយ ឬខ្លឹមសារផ្លូវភេទ" } },
  { value: "violence", label: { en: "Violence", km: "អំពើហិង្សា" } },
  { value: "hate", label: { en: "Hate speech", km: "ពាក្យសម្តីញុះញង់ស្អប់" } },
  { value: "underage", label: { en: "Someone under 18", km: "នរណាម្នាក់អាយុក្រោម ១៨ ឆ្នាំ" } },
  { value: "scam", label: { en: "Scam or fraud", km: "ការបោកប្រាស់" } },
  { value: "fake_profile", label: { en: "Fake profile", km: "គណនីក្លែងក្លាយ" } },
  { value: "false_info", label: { en: "False information", km: "ព័ត៌មានមិនពិត" } },
  { value: "illegal_goods", label: { en: "Selling illegal goods", km: "លក់ទំនិញខុសច្បាប់" } },
  { value: "other", label: { en: "Something else", km: "ផ្សេងទៀត" } },
]

export const BUG_REASONS: { value: string; label: CopyText }[] = [
  { value: "broken", label: { en: "Something isn’t working", km: "មានអ្វីមួយមិនដំណើរការ" } },
  { value: "slow", label: { en: "A page is slow or won’t load", km: "ទំព័រយឺត ឬមិនផ្ទុក" } },
  { value: "wrong_info", label: { en: "Something shows the wrong info", km: "បង្ហាញព័ត៌មានខុស" } },
  { value: "account", label: { en: "Problem with my account or login", km: "បញ្ហាគណនី ឬការចូល" } },
  { value: "other", label: { en: "Something else", km: "ផ្សេងទៀត" } },
]

const TITLES: Record<ReportTargetType | "bug", CopyText> = {
  post: { en: "Report post", km: "រាយការណ៍ការបង្ហោះ" },
  reel: { en: "Report clip", km: "រាយការណ៍ក្លីប" },
  comment: { en: "Report comment", km: "រាយការណ៍មតិ" },
  message: { en: "Report message", km: "រាយការណ៍សារ" },
  user: { en: "Report account", km: "រាយការណ៍គណនី" },
  story: { en: "Report story", km: "រាយការណ៍រឿង" },
  bug: { en: "Report a problem", km: "រាយការណ៍បញ្ហា" },
}

export const REPORT_DETAILS_MAX = 500

/** Pure: the POST /reports body (details trimmed, omitted when empty). */
export function buildReportBody(target: ReportTarget, reason: ReportReason, details: string) {
  const d = details.trim().slice(0, REPORT_DETAILS_MAX)
  return { targetType: target.type, targetId: target.id, reason, ...(d ? { details: d } : {}) }
}

/** Pure: plain-text bug report for copying (there is no bug-report endpoint). */
export function buildBugReportText(reason: string, details: string, context: { url?: string; userAgent?: string }) {
  const label = BUG_REASONS.find((r) => r.value === reason)?.label.en ?? reason
  return [
    `Zolie web — problem report`,
    `What: ${label}`,
    details.trim() ? `Details: ${details.trim()}` : null,
    context.url ? `Page: ${context.url}` : null,
    context.userAgent ? `Browser: ${context.userAgent}` : null,
    `Time: ${new Date().toISOString()}`,
  ]
    .filter(Boolean)
    .join("\n")
}

type Step = "reason" | "details" | "sent"

export function ReportFlow({
  target,
  onClose,
  inDialog = false,
}: {
  /** "bug" = the problem-report variant (no endpoint) */
  target: ReportTarget | "bug"
  onClose: () => void
  inDialog?: boolean
}) {
  const { t, locale } = useLocale()
  const isBug = target === "bug"
  const reasons = isBug ? BUG_REASONS : REPORT_REASONS
  const [step, setStep] = useState<Step>("reason")
  const [reason, setReason] = useState<string>("")
  const [details, setDetails] = useState("")
  const [block, setBlock] = useState(false)
  const [sending, setSending] = useState(false)
  const [already, setAlready] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const ids = useId()
  const reasonLabel = reasons.find((r) => r.value === reason)?.label
  const owner = isBug ? undefined : target.label
  const canBlock = !isBug && target.type === "user"

  async function send() {
    if (isBug) {
      const text = buildBugReportText(reason, details, {
        url: typeof window !== "undefined" ? document.referrer || window.location.href : undefined,
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
      })
      try {
        await navigator.clipboard.writeText(text)
        toast.success(t({ en: "Report copied", km: "បានចម្លងរបាយការណ៍" }))
      } catch {
        toast.error(t({ en: "Couldn’t copy. Select the text and copy it.", km: "មិនអាចចម្លងបាន។" }))
      }
      setStep("sent")
      return
    }
    setSending(true)
    try {
      await api.reports.create(buildReportBody(target, reason as ReportReason, details))
    } catch (e) {
      if (hasCode(e, "ALREADY_REPORTED")) {
        setAlready(true)
      } else {
        toast.error(t({ en: "Couldn’t send your report", km: "មិនអាចផ្ញើរបាយការណ៍បានទេ" }), {
          description: errorMessage(e, locale),
        })
        setSending(false)
        return
      }
    }
    if (canBlock && block) {
      try {
        await api.users.block(target.id)
        setBlocked(true)
      } catch (e) {
        toast.error(t({ en: "Report sent, but blocking failed", km: "បានផ្ញើរបាយការណ៍ ប៉ុន្តែមិនអាចបិទបាំងបាន" }), {
          description: errorMessage(e, locale),
        })
      }
    }
    setSending(false)
    setStep("sent")
  }

  const title =
    step === "reason"
      ? t(TITLES[isBug ? "bug" : target.type])
      : step === "details"
        ? t({ en: "Tell us more", km: "ប្រាប់យើងបន្ថែម" })
        : isBug
          ? t({ en: "Thanks", km: "អរគុណ" })
          : already
            ? t({ en: "Already reported", km: "បានរាយការណ៍រួចហើយ" })
            : t({ en: "Report sent", km: "បានផ្ញើរបាយការណ៍" })
  const Title = inDialog ? DialogTitle : "h1"
  const Description = inDialog ? DialogDescription : "p"

  return (
    <div className="flex min-h-0 flex-1 flex-col" lang={locale}>
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4 sm:px-6">
        {step === "details" && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="-ml-2 press"
            aria-label={t({ en: "Back", km: "ត្រឡប់" })}
            onClick={() => setStep("reason")}
          >
            <ArrowLeft />
          </Button>
        )}
        <Title className="flex-1 text-title-l text-foreground">{title}</Title>
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mr-2 press"
          aria-label={t({ en: "Close", km: "បិទ" })}
          onClick={onClose}
        >
          <X />
        </Button>
      </div>

      {step === "reason" && (
        <form
          key="reason"
          className="flex min-h-0 animate-fade-in flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (reason) setStep("details")
          }}
        >
          <div className="min-h-0 overflow-y-auto px-4 pt-4 sm:px-6">
            <Description id={`${ids}-q`} className="mb-3 text-body-m text-muted-foreground">
              {isBug
                ? t({
                    en: "What went wrong? A short note helps us fix it faster.",
                    km: "មានបញ្ហាអ្វី? ការពិពណ៌នាខ្លីៗជួយយើងជួសជុលបានលឿន។",
                  })
                : owner
                  ? t({
                      en: `Why are you reporting this? ${owner} won’t know it was you.`,
                      km: `ហេតុអ្វីអ្នករាយការណ៍? ${owner} នឹងមិនដឹងថាជាអ្នកទេ។`,
                    })
                  : t({
                      en: "Why are you reporting this? They won’t know it was you.",
                      km: "ហេតុអ្វីអ្នករាយការណ៍? គេនឹងមិនដឹងថាជាអ្នកទេ។",
                    })}
            </Description>
            <RadioGroup value={reason} onValueChange={setReason} aria-labelledby={`${ids}-q`} className="gap-0.5">
              {reasons.map((r) => (
                <label
                  key={r.value}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] px-3 text-body-l text-foreground transition-colors duration-micro",
                    reason === r.value ? "bg-brand-soft font-semibold" : "hover:bg-subtle",
                  )}
                >
                  <span className="flex-1 py-2">{t(r.label)}</span>
                  <RadioGroupItem
                    value={r.value}
                    className="size-[22px] border-[1.5px] border-line-strong data-checked:border-primary data-checked:bg-surface [&_[data-slot=radio-group-indicator]]:size-[22px] [&_[data-slot=radio-group-indicator]>span]:size-2.5 [&_[data-slot=radio-group-indicator]>span]:bg-primary"
                  />
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex shrink-0 justify-end gap-3 px-4 pt-5 pb-5 sm:px-6 sm:pb-6">
            <Button type="button" variant="outline" size="lg" className="press" onClick={onClose}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button type="submit" size="lg" className="press" disabled={!reason}>
              {t({ en: "Next", km: "បន្ទាប់" })} <ArrowRight />
            </Button>
          </div>
        </form>
      )}

      {step === "details" && (
        <form
          key="details"
          className="flex animate-fade-in flex-col gap-4 px-4 pt-4 pb-5 sm:px-6 sm:pb-6"
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          {reasonLabel && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-label-m text-muted-foreground">
              <Flag className="size-3.5" aria-hidden="true" /> {t(reasonLabel)}
            </span>
          )}
          <div>
            <label htmlFor={`${ids}-details`} className="sr-only">
              {t({ en: "Details", km: "ព័ត៌មានលម្អិត" })}
            </label>
            <Textarea
              id={`${ids}-details`}
              autoFocus
              value={details}
              maxLength={REPORT_DETAILS_MAX}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isBug
                  ? t({ en: "What were you doing when it happened?", km: "អ្នកកំពុងធ្វើអ្វីពេលវាកើតឡើង?" })
                  : t({
                      en: "Anything that helps us understand — what happened, when, links…",
                      km: "អ្វីដែលជួយយើងយល់ — រឿងអ្វីកើតឡើង ពេលណា តំណភ្ជាប់…",
                    })
              }
              className="min-h-[120px]"
              aria-describedby={`${ids}-count`}
            />
            <p id={`${ids}-count`} className="mt-2 text-caption text-faint">
              {t({ en: "Optional", km: "ស្រេចចិត្ត" })} · {details.length} / {REPORT_DETAILS_MAX}
            </p>
          </div>
          {canBlock && (
            <label className="flex cursor-pointer items-start gap-3 rounded-[16px] bg-subtle p-3.5">
              <Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} className="mt-0.5" />
              <span>
                <span className="block text-title-s text-foreground">
                  {t({ en: "Also block this account", km: "បិទបាំងគណនីនេះផងដែរ" })}
                </span>
                <span className="block text-caption text-muted-foreground">
                  {t({
                    en: "They won’t be able to message or find you",
                    km: "គេនឹងមិនអាចផ្ញើសារ ឬស្វែងរកអ្នកបានទេ",
                  })}
                </span>
              </span>
            </label>
          )}
          {isBug && (
            <p className="rounded-[16px] bg-subtle p-3.5 text-caption text-muted-foreground">
              {t({
                en: "Problem reports can’t be sent from the website yet. We’ll copy a short report you can paste to the Zolie team.",
                km: "មិនទាន់អាចផ្ញើរបាយការណ៍បញ្ហាពីគេហទំព័របានទេ។ យើងនឹងចម្លងរបាយការណ៍ខ្លីមួយ ដែលអ្នកអាចបិទភ្ជាប់ផ្ញើទៅក្រុម Zolie។",
              })}
            </p>
          )}
          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              size="lg"
              className="press"
              variant={isBug ? "default" : "destructive"}
              disabled={sending}
            >
              {sending ? <Loader2 className="animate-spin" /> : isBug ? <Copy /> : <Flag />}
              {sending
                ? t({ en: "Sending…", km: "កំពុងផ្ញើ…" })
                : isBug
                  ? t({ en: "Copy report", km: "ចម្លងរបាយការណ៍" })
                  : t({ en: "Submit report", km: "ដាក់ស្នើរបាយការណ៍" })}
            </Button>
          </div>
        </form>
      )}

      {step === "sent" && (
        <div key="sent" className="flex animate-fade-in flex-col items-center px-6 pt-6 pb-6 text-center" role="status">
          <div className="flex size-[88px] animate-pop items-center justify-center rounded-full bg-success-soft text-success">
            <Check className="size-9" strokeWidth={1.8} />
          </div>
          <p className="mt-5 text-h3 text-foreground">
            {isBug
              ? t({ en: "Thanks for telling us", km: "អរគុណដែលបានប្រាប់យើង" })
              : already
                ? t({ en: "You already reported this", km: "អ្នកបានរាយការណ៍រឿងនេះរួចហើយ" })
                : t({ en: "Thanks for keeping Zolie safe", km: "អរគុណដែលជួយរក្សា Zolie ឲ្យមានសុវត្ថិភាព" })}
          </p>
          <p className="mt-2 max-w-sm text-body-m text-muted-foreground">
            {isBug
              ? t({
                  en: "The report is on your clipboard. You can also look for answers in Help.",
                  km: "របាយការណ៍ស្ថិតនៅក្នុងក្ដារតម្បៀតខ្ទាស់។ អ្នកក៏អាចរកចម្លើយក្នុងជំនួយផងដែរ។",
                })
              : t({
                  en: "We’ll review it as soon as we can. You can follow the status in Help & safety → Your reports.",
                  km: "យើងនឹងពិនិត្យវាឱ្យបានឆាប់តាមដែលអាចធ្វើបាន។ អ្នកអាចតាមដានស្ថានភាពក្នុង ជំនួយ និងសុវត្ថិភាព → របាយការណ៍របស់អ្នក។",
                })}
          </p>
          {blocked && (
            <span className="mt-4 animate-fade-in rounded-full bg-subtle px-3 py-1 text-label-m text-muted-foreground">
              {t({ en: `${owner ?? "This account"} is blocked`, km: `${owner ?? "គណនីនេះ"} ត្រូវបានបិទបាំង` })}
            </span>
          )}
          <div className="mt-6 flex w-full justify-end gap-3">
            <Button variant="outline" size="lg" className="press" asChild>
              <Link href={isBug ? "/settings/help" : "/settings/help#reports"} onClick={onClose}>
                {isBug ? t({ en: "Open Help", km: "បើកជំនួយ" }) : t({ en: "Your reports", km: "របាយការណ៍របស់អ្នក" })}
              </Link>
            </Button>
            <Button size="lg" className="press" onClick={onClose} autoFocus>
              {t({ en: "Done", km: "រួចរាល់" })}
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
        size="md"
        className="gap-0 overflow-hidden p-0 pb-[env(safe-area-inset-bottom)] sm:p-0"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>("[role=radio]")?.focus()
        }}
      >
        <ReportFlow key={run} target={target} inDialog onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
