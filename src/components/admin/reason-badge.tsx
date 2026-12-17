"use client"

import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { ReportReason, ReportTargetType } from "@/types/api"

export const REASON_LABEL: Record<ReportReason, Copy> = {
  spam: { en: "Spam", km: "សារឥតបានការ" },
  scam: { en: "Scam", km: "ការបោកប្រាស់" },
  harassment: { en: "Harassment", km: "ការយាយី" },
  nudity: { en: "Nudity", km: "អាក្រាត" },
  underage: { en: "Underage", km: "អនីតិជន" },
  violence: { en: "Violence", km: "អំពើហិង្សា" },
  hate: { en: "Hate speech", km: "ការស្អប់" },
  fake_profile: { en: "Fake profile", km: "ប្រវត្តិរូបក្លែងក្លាយ" },
  false_info: { en: "False info", km: "ព័ត៌មានមិនពិត" },
  illegal_goods: { en: "Illegal goods", km: "ទំនិញខុសច្បាប់" },
  other: { en: "Other", km: "ផ្សេងៗ" },
}

export const TARGET_LABEL: Record<ReportTargetType, Copy> = {
  user: { en: "Profile", km: "ប្រវត្តិរូប" },
  post: { en: "Post", km: "ការបង្ហោះ" },
  reel: { en: "Clip", km: "ក្លីប" },
  comment: { en: "Comment", km: "មតិ" },
  story: { en: "Story", km: "រឿង" },
  message: { en: "Message", km: "សារ" },
}

/** Severity drives the tone: red = act first, amber = serious, grey = low */
export const SEVERITY: Record<ReportReason, "high" | "mid" | "low"> = {
  scam: "high",
  underage: "high",
  violence: "high",
  hate: "high",
  illegal_goods: "high",
  harassment: "mid",
  nudity: "mid",
  fake_profile: "low",
  spam: "low",
  false_info: "low",
  other: "low",
}

export function ReasonBadge({ reason, className }: { reason: ReportReason; className?: string }) {
  const { t, locale } = useLocale()
  const tone = SEVERITY[reason] ?? "low"
  return (
    <span
      lang={locale}
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-label-s whitespace-nowrap",
        // Red is kept for destructive actions only; severity reads through amber weight
        tone === "high" && "bg-warning-soft font-bold text-warning ring-1 ring-warning/40 ring-inset",
        tone === "mid" && "bg-warning-soft text-warning",
        tone === "low" && "bg-subtle text-muted-foreground",
        className,
      )}
    >
      {t(REASON_LABEL[reason] ?? REASON_LABEL.other)}
    </span>
  )
}
