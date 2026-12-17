import { cn } from "@/lib/utils"
import type { ReportReason } from "@/types/api"

export const REASON_LABEL: Record<ReportReason, string> = {
  SPAM: "Spam",
  SCAM: "Scam",
  HARASSMENT: "Harassment",
  NUDITY: "Nudity",
  UNDERAGE: "Underage",
  VIOLENCE: "Violence",
  HATE: "Hate speech",
  FAKE_PROFILE: "Fake profile",
  FALSE_INFO: "False info",
  ILLEGAL_GOODS: "Illegal goods",
  OTHER: "Other",
}

// Severity drives the tone: red = act first, amber = serious, grey = low
const TONE: Record<ReportReason, "high" | "mid" | "low"> = {
  SCAM: "high",
  UNDERAGE: "high",
  VIOLENCE: "high",
  HATE: "high",
  ILLEGAL_GOODS: "high",
  HARASSMENT: "mid",
  NUDITY: "mid",
  FAKE_PROFILE: "low",
  SPAM: "low",
  FALSE_INFO: "low",
  OTHER: "low",
}

export function ReasonBadge({ reason, className }: { reason: ReportReason; className?: string }) {
  const tone = TONE[reason]
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-label-s whitespace-nowrap",
        tone === "high" && "bg-danger-soft text-danger",
        tone === "mid" && "bg-warning-soft text-warning",
        tone === "low" && "bg-subtle text-muted-foreground",
        className,
      )}
    >
      {REASON_LABEL[reason]}
    </span>
  )
}
