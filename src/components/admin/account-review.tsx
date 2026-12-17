"use client"

/**
 * Account review (Figma: Admin · Account review): GET /admin/users/{id} → account, reports against it
 * (reportsAgainst) and the moderation actions taken on it (actions). Account-level actions (V9) go through
 * POST /admin/users/{id}/actions (see AccountActions).
 */
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, UserX } from "lucide-react"

import { EmptyState, VerifiedBadge } from "@/components/shared/bits"
import { AdminUserBodySkeleton } from "@/components/events/page-skeletons"
import { InlineError } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { hasCode } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { longDate } from "@/lib/format"
import { useLocale, type Copy, type Locale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { AdminUserResponse, ModerationActionResponse } from "@/types/api"

import { AccountActions } from "./account-actions"
import { ReasonBadge, TARGET_LABEL } from "./reason-badge"

const ACTION_LABEL: Record<string, { label: Copy; dot: string }> = {
  remove_content: { label: { en: "Content removed", km: "បានដកខ្លឹមសារ" }, dot: "bg-[#dc2626]" },
  verify_user: { label: { en: "Verified", km: "បានផ្ទៀងផ្ទាត់" }, dot: "bg-[#2563eb]" },
  unverify_user: { label: { en: "Verification removed", km: "បានដកការផ្ទៀងផ្ទាត់" }, dot: "bg-line-strong" },
  force_logout: { label: { en: "Signed out everywhere", km: "បានចាកចេញគ្រប់ទីកន្លែង" }, dot: "bg-[#f59e0b]" },
  warn_user: { label: { en: "Warned", km: "បានព្រមាន" }, dot: "bg-[#f59e0b]" },
  suspend_user: { label: { en: "Suspended", km: "បានផ្អាក" }, dot: "bg-[#dc2626]" },
  unsuspend_user: { label: { en: "Suspension lifted", km: "បានលុបការផ្អាក" }, dot: "bg-[#16a34a]" },
  dismiss_report: { label: { en: "Report dismissed", km: "បានច្រានចោល" }, dot: "bg-line-strong" },
}
export const actionLabel = (a: ModerationActionResponse["action"]) =>
  ACTION_LABEL[a.toLowerCase()] ?? { label: { en: a, km: a }, dot: "bg-line-strong" }

const fmtDate = (iso: string, locale: Locale) => longDate(iso, locale)

export function AccountReview() {
  const { id } = useParams<{ id: string }>()
  const { t } = useLocale()
  const { data, error, mutate } = useApi(["admin-user", id], () => api.admin.user(id))
  if (!data) {
    if (hasCode(error, "NOT_FOUND")) {
      return (
        <div className="px-4 pt-7 md:px-8">
          <div className="rounded-[24px] border border-line bg-surface">
            <EmptyState
              icon={<UserX />}
              title={t({ en: "Account not found", km: "រកមិនឃើញគណនី" })}
              description={t({ en: "It may have been deleted.", km: "វាប្រហែលជាត្រូវបានលុប។" })}
            />
          </div>
        </div>
      )
    }
    if (error) {
      return (
        <div className="px-4 pt-7 md:px-8">
          <InlineError error={error} onRetry={() => void mutate()} />
        </div>
      )
    }
    return <AdminUserBodySkeleton />
  }
  return <Review account={data} onChange={(a) => void mutate(a, { revalidate: true })} />
}

function Review({ account: a, onChange }: { account: AdminUserResponse; onChange: (a: AdminUserResponse) => void }) {
  const { t, locale } = useLocale()
  const open = a.reportsAgainst.filter((r) => r.status === "open" || r.status === "reviewing").length
  const status = a.deleteAfter ? "deleting" : a.status

  const facts = [
    a.displayName,
    a.email,
    `${t({ en: "role", km: "តួនាទី" })} ${a.role}`,
    a.ageGroup && `${t({ en: "age group", km: "ក្រុមអាយុ" })} ${a.ageGroup}`,
    `${t({ en: "joined", km: "ចូលរួម" })} ${fmtDate(a.createdAt, locale)}`,
    a.lastActiveAt && `${t({ en: "last active", km: "សកម្មចុងក្រោយ" })} ${fmtDate(a.lastActiveAt, locale)}`,
    a.deleteAfter && `${t({ en: "deletes on", km: "លុបនៅ" })} ${fmtDate(a.deleteAfter, locale)}`,
  ].filter(Boolean)

  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <Link
        href="/admin/users"
        lang={locale}
        className="mb-4 inline-flex items-center gap-1.5 rounded-full text-label-m text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {t({ en: "Accounts", km: "គណនី" })}
      </Link>

      <section className="flex animate-enter flex-col gap-5 rounded-[24px] border border-line bg-surface p-5 md:flex-row md:items-center">
        <UserAvatar src={null} name={a.displayName} alt="" size={72} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-1.5 text-h2 break-all text-foreground">
              @{a.username} {a.verified && <VerifiedBadge className="size-5" />}
            </h1>
            <span
              lang={locale}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-label-s",
                status === "active" && "bg-success-soft text-success",
                status === "suspended" && "bg-warning-soft text-warning",
                status !== "active" && status !== "suspended" && "bg-subtle text-muted-foreground",
              )}
            >
              {status === "suspended"
                ? a.suspendedUntil
                  ? t({
                      en: `suspended until ${fmtDate(a.suspendedUntil, locale)}`,
                      km: `ផ្អាករហូតដល់ ${fmtDate(a.suspendedUntil, locale)}`,
                    })
                  : t({ en: "suspended until lifted", km: "ផ្អាករហូតដល់លុបចោល" })
                : status}
            </span>
          </div>
          <p className="mt-1 text-body-s break-words text-muted-foreground">{facts.join(" · ")}</p>
          <ul lang={locale} className="mt-2.5 flex flex-wrap gap-2 text-caption text-muted-foreground">
            <li className="rounded-full bg-subtle px-2.5 py-1">
              <b className="font-semibold text-foreground">{a.reportsAgainst.length}</b>{" "}
              {t({ en: "reports against", km: "របាយការណ៍ប្រឆាំង" })}
            </li>
            <li className="rounded-full bg-subtle px-2.5 py-1">
              <b className="font-semibold text-foreground">{a.actions.length}</b>{" "}
              {t({ en: "previous actions", km: "សកម្មភាពមុនៗ" })}
            </li>
          </ul>
        </div>
        <div className="flex shrink-0 flex-col gap-2 md:w-[220px]">
          <Button variant="outline" asChild lang={locale}>
            <Link href={`/u/${a.username}`} target="_blank">
              {t({ en: "Open profile", km: "បើកប្រវត្តិរូប" })}
            </Link>
          </Button>
          <AccountActions account={a} onChange={onChange} />
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <section
          aria-labelledby="acc-reports"
          className="animate-enter rounded-[24px] border border-line bg-surface p-4 [animation-delay:60ms] md:p-5"
        >
          <h2 id="acc-reports" lang={locale} className="mb-3 text-title-l text-foreground">
            {t({ en: "Reports against this account", km: "របាយការណ៍ប្រឆាំងគណនីនេះ" })}{" "}
            <span className="text-body-m text-faint">
              · {open} {t({ en: "open", km: "បើក" })}
            </span>
          </h2>
          {a.reportsAgainst.length === 0 ? (
            <p lang={locale} className="text-body-m text-muted-foreground">
              {t({ en: "No reports about this profile.", km: "គ្មានរបាយការណ៍អំពីប្រវត្តិរូបនេះទេ។" })}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {a.reportsAgainst.map((r) => (
                <li
                  key={r.id}
                  className="flex min-h-11 flex-wrap items-center gap-3 rounded-[12px] bg-subtle px-3 py-2"
                >
                  <ReasonBadge reason={r.reason} className="bg-surface" />
                  <span className="min-w-0 flex-1 text-body-m text-foreground">
                    {r.details || t(TARGET_LABEL[r.targetType])}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-caption",
                      r.status === "open" ? "font-semibold text-warning" : "text-faint",
                    )}
                  >
                    {r.status} · <RelativeTime iso={r.createdAt} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="acc-history"
          className="animate-enter rounded-[24px] border border-line bg-surface p-4 [animation-delay:120ms] md:p-5"
        >
          <h2 id="acc-history" lang={locale} className="mb-3 text-title-l text-foreground">
            {t({ en: "Action history", km: "ប្រវត្តិសកម្មភាព" })}
          </h2>
          {a.actions.length === 0 ? (
            <p lang={locale} className="text-body-m text-muted-foreground">
              {t({ en: "No actions yet.", km: "មិនទាន់មានសកម្មភាព។" })}
            </p>
          ) : (
            <ol className="flex flex-col gap-4">
              {a.actions.map((h) => {
                const l = actionLabel(h.action)
                return (
                  <li key={h.id} className="flex gap-3">
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", l.dot)} aria-hidden="true" />
                    <div>
                      <p lang={locale} className="text-title-s text-foreground">
                        {t(l.label)} · {fmtDate(h.createdAt, locale)}
                      </p>
                      {h.note && <p className="text-caption text-muted-foreground">{h.note}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
