"use client"

/**
 * Report queue (Figma: Admin · Report queue): GET /admin/reports?status=open|reviewing|resolved|dismissed
 * (cursor paged, oldest first) + review panel. Actions: POST /admin/reports/{id}/actions
 * {action: remove|warn|suspend|unsuspend|dismiss, suspendedUntil?, note}. Acting removes the report
 * from the queue at once and selects the next one; a failure puts it back with a toast.
 */
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { ExternalLink, Inbox, Loader2, Search } from "lucide-react"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"
import { toast } from "sonner"

import { AdminQueueRowSkeleton } from "@/components/events/page-skeletons"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useMediaQuery } from "@/hooks/use-media-query"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { fullNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { AdminReportResponse, ModerationActionRequest, ReportReason, ReportStatus } from "@/types/api"

import { REASON_LABEL, ReasonBadge, TARGET_LABEL } from "./reason-badge"

export type Action = ModerationActionRequest["action"]

export const reportsKey = (status: ReportStatus) => ["admin-reports", status] as const
export const useReportQueue = (status: ReportStatus) =>
  useCursorList(reportsKey(status), (cursor) => api.admin.reports(status, { cursor, limit: 30 }))

const STATUSES: { id: ReportStatus; label: Copy }[] = [
  { id: "open", label: { en: "Open", km: "បើក" } },
  { id: "reviewing", label: { en: "Reviewing", km: "កំពុងពិនិត្យ" } },
  { id: "resolved", label: { en: "Resolved", km: "បានដោះស្រាយ" } },
  { id: "dismissed", label: { en: "Dismissed", km: "បានច្រានចោល" } },
]

const FILTERS: (ReportReason | "all")[] = ["all", "underage", "scam", "harassment", "nudity", "hate", "spam"]

export const SUSPEND_FOR: { days: number | null; label: Copy }[] = [
  { days: 1, label: { en: "1 day", km: "១ ថ្ងៃ" } },
  { days: 7, label: { en: "7 days", km: "៧ ថ្ងៃ" } },
  { days: 30, label: { en: "30 days", km: "៣០ ថ្ងៃ" } },
  { days: null, label: { en: "Until lifted", km: "រហូតដល់លុបចោល" } },
]

const ACTIONS: { value: Action; label: Copy }[] = [
  { value: "remove", label: { en: "Remove", km: "ដកចេញ" } },
  { value: "warn", label: { en: "Warn", km: "ព្រមាន" } },
  { value: "suspend", label: { en: "Suspend", km: "ផ្អាក" } },
  { value: "dismiss", label: { en: "Dismiss", km: "ច្រានចោល" } },
]

/** Default note to the owner for each action (editable). */
export function defaultNote(action: Action, r: AdminReportResponse["report"]): string {
  const rule = REASON_LABEL[r.reason]?.en.toLowerCase() ?? "community"
  const noun = TARGET_LABEL[r.targetType]?.en.toLowerCase() ?? "content"
  switch (action) {
    case "remove":
      return `Your ${noun} was removed under our ${rule} rules.`
    case "warn":
      return `Your ${noun} was reported for ${rule}. Next time it may be removed.`
    case "suspend":
      return `Your account is paused because of ${rule} reports.`
    case "unsuspend":
      return "Suspension lifted after review."
    case "dismiss":
      return ""
  }
}

/** Builds the request body; suspendedUntil is `days` from `now` (omitted = until lifted). */
export function actionBody(
  action: Action,
  note: string,
  days: number | null,
  now = Date.now(),
): ModerationActionRequest {
  return {
    action,
    ...(action === "suspend" && days ? { suspendedUntil: new Date(now + days * 86_400_000).toISOString() } : {}),
    ...(note.trim() ? { note: note.trim() } : {}),
  }
}

/** Client-side filter over the loaded page(s): reason + free-text search (id, @user, preview). */
export function filterReports(items: AdminReportResponse[], reason: ReportReason | "all", query: string) {
  const q = query.trim().toLowerCase().replace(/^[@#]/, "")
  return items.filter((r) => {
    if (reason !== "all" && r.report.reason !== reason) return false
    if (!q) return true
    return [r.report.id, r.reporter?.username, r.targetOwner?.username, r.targetPreview, r.report.details]
      .filter(Boolean)
      .some((s) => String(s).toLowerCase().includes(q))
  })
}

export function ReportQueue() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const [status, setStatus] = useState<ReportStatus>("open")
  const list = useReportQueue(status)
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  const [reason, setReason] = useState<ReportReason | "all">("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const isDesktop = useMediaQuery("(min-width: 1024px)", true)
  const searchRef = useRef<HTMLInputElement>(null)

  // "/" jumps to search, like most moderation tools
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement
      if (e.key !== "/" || el.closest("input, textarea, [contenteditable=true]")) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const visible = useMemo(() => filterReports(list.items, reason, query), [list.items, reason, query])
  const selected = visible.find((r) => r.report.id === selectedId) ?? (isDesktop ? visible[0] : undefined) ?? null

  function select(id: string) {
    setSelectedId(id)
    if (!isDesktop) setSheetOpen(true)
  }

  function nextAfter(id: string) {
    const idx = visible.findIndex((r) => r.report.id === id)
    const rest = visible.filter((r) => r.report.id !== id)
    return rest[Math.min(Math.max(idx, 0), rest.length - 1)] ?? null
  }

  async function act(item: AdminReportResponse, body: ModerationActionRequest) {
    const id = item.report.id
    const at = list.items.findIndex((r) => r.report.id === id)
    const next = nextAfter(id)
    // Optimistic: out of the queue now, next report selected
    list.update((items) => items.filter((r) => r.report.id !== id))
    setSelectedId(next?.report.id ?? null)
    if (!next) setSheetOpen(false)
    try {
      const res = await api.admin.act(id, body)
      toast.success(
        body.action === "dismiss"
          ? t({ en: "Report dismissed", km: "បានច្រានចោលរបាយការណ៍" })
          : t({ en: "Action applied", km: "បានអនុវត្តសកម្មភាព" }),
        { description: item.targetOwner ? `@${item.targetOwner.username}` : undefined },
      )
      void mutate(reportsKey(res.report.status))
      void mutate(["admin-stats"])
      if (body.action === "unsuspend") list.update((items) => items.map((r) => (r.report.id === id ? res : r)))
    } catch (e) {
      list.update((items) => {
        if (items.some((r) => r.report.id === id)) return items
        const copy = [...items]
        copy.splice(Math.max(0, at), 0, item)
        return copy
      })
      setSelectedId(id)
      toast.error(t({ en: "Couldn’t apply that", km: "មិនអាចអនុវត្តបានទេ" }), { description: errorMessage(e, locale) })
    }
  }

  async function unsuspend(item: AdminReportResponse, note: string) {
    try {
      const res = await api.admin.act(item.report.id, actionBody("unsuspend", note, null))
      list.update((items) => items.map((r) => (r.report.id === res.report.id ? res : r)))
      toast.success(t({ en: "Suspension lifted", km: "បានលុបការផ្អាក" }))
    } catch (e) {
      toast.error(t({ en: "Couldn’t lift the suspension", km: "មិនអាចលុបការផ្អាកបានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  const panel = (inSheet: boolean) =>
    selected ? (
      <ReviewPanel
        key={selected.report.id}
        item={selected}
        inSheet={inSheet}
        onAct={(body) => void act(selected, body)}
        onUnsuspend={(note) => unsuspend(selected, note)}
        onSkip={() => {
          const next = nextAfter(selected.report.id)
          if (next) setSelectedId(next.report.id)
          else toast(t({ en: "That was the last one in this view", km: "នេះជារបាយការណ៍ចុងក្រោយ" }))
        }}
      />
    ) : null

  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 lang={locale} className="text-h1 text-foreground">
            {t({ en: "Report queue", km: "ជួររបាយការណ៍" })}
          </h1>
          <p lang={locale} className="text-body-m text-muted-foreground">
            {list.isLoading ? "…" : `${list.items.length}${list.hasMore ? "+" : ""} `}
            {t(STATUSES.find((s) => s.id === status)!.label).toLowerCase()}
            {status === "open" && list.items[0] && (
              <>
                {" · "}
                {t({ en: "oldest ", km: "ចាស់បំផុត " })}
                <RelativeTime iso={list.items[0].report.createdAt} long />
              </>
            )}
          </p>
        </div>
        <div className="relative w-full sm:w-[340px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <label htmlFor="queue-search" className="sr-only">
            {t({ en: "Search by user, ID or content", km: "ស្វែងរកតាមអ្នកប្រើ លេខសម្គាល់ ឬខ្លឹមសារ" })}
          </label>
          <input
            ref={searchRef}
            id="queue-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t({ en: "Search loaded reports", km: "ស្វែងរករបាយការណ៍" })}
            className="h-11 w-full rounded-full border border-line-default bg-surface pr-12 pl-11 text-body-m text-foreground outline-none placeholder:text-faint focus-visible:border-ring focus-visible:shadow-focus"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[6px] border border-line-default px-1.5 text-label-s text-muted-foreground sm:block">
            /
          </kbd>
        </div>
      </div>

      <StatsBand />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t({ en: "Filter by reason", km: "តម្រងតាមមូលហេតុ" })}
          className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              lang={locale}
              aria-pressed={reason === f}
              onClick={() => setReason(f)}
              className={cn(
                "h-9 shrink-0 press rounded-full border px-3.5 text-label-l whitespace-nowrap transition-colors duration-micro outline-none focus-visible:shadow-focus",
                reason === f
                  ? "border-transparent bg-brand text-white"
                  : "border-line-default bg-surface text-foreground hover:bg-subtle",
              )}
            >
              {f === "all" ? t({ en: "All reasons", km: "គ្រប់មូលហេតុ" }) : t(REASON_LABEL[f])}
            </button>
          ))}
        </div>
        <SegmentedTabs
          ariaLabel={t({ en: "Status", km: "ស្ថានភាព" })}
          value={status}
          onChange={(s) => {
            setStatus(s)
            setSelectedId(null)
          }}
          items={STATUSES.map((s) => ({ id: s.id, label: t(s.label), lang: locale }))}
        />
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px]">
        <section
          aria-label={t({ en: "Reports", km: "របាយការណ៍" })}
          className="overflow-hidden rounded-[20px] border border-line bg-surface"
        >
          <div
            aria-hidden="true"
            lang={locale}
            className="hidden grid-cols-[minmax(0,2fr)_120px_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-line bg-subtle/60 px-4 py-3 text-label-m text-muted-foreground md:grid"
          >
            <span>{t({ en: "Target", km: "គោលដៅ" })}</span>
            <span>{t({ en: "Reason", km: "មូលហេតុ" })}</span>
            <span>{t({ en: "Reporter", km: "អ្នករាយការណ៍" })}</span>
            <span>{t({ en: "Owner", km: "ម្ចាស់" })}</span>
          </div>
          {list.isLoading ? (
            <div className="flex flex-col gap-1 p-2" aria-busy="true">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 px-2 py-2">
                  <Skeleton className="size-10 rounded-[10px]" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-3 w-16 rounded-full" />
                    <Skeleton className="h-3.5 w-3/5 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : list.error && list.items.length === 0 ? (
            <InlineError className="m-3 border-0" error={list.error} onRetry={() => void list.refresh()} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={<Inbox />}
              title={
                status === "open"
                  ? t({ en: "Nothing to review here", km: "គ្មានអ្វីត្រូវពិនិត្យទេ" })
                  : t({ en: "No reports here", km: "គ្មានរបាយការណ៍" })
              }
              description={
                query || reason !== "all"
                  ? t({ en: "Try another reason or clear the search.", km: "សាកល្បងមូលហេតុផ្សេង ឬសម្អាតការស្វែងរក។" })
                  : t({ en: "New reports will show up here as they come in.", km: "របាយការណ៍ថ្មីនឹងបង្ហាញនៅទីនេះ។" })
              }
              action={
                query || reason !== "all" ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("")
                      setReason("all")
                    }}
                  >
                    {t({ en: "Clear filters", km: "សម្អាតតម្រង" })}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <ul>
                {visible.map((r, i) => {
                  const active = r.report.id === selected?.report.id
                  return (
                    <li
                      key={r.report.id}
                      style={staggerStyle(i, firstLoad)}
                      className={cn("border-b border-line last:border-b-0", firstLoad && "animate-enter stagger")}
                    >
                      <button
                        type="button"
                        onClick={() => select(r.report.id)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors duration-micro outline-none focus-visible:bg-hover md:grid-cols-[minmax(0,2fr)_120px_minmax(0,1fr)_minmax(0,1fr)]",
                          active ? "hover:bg-subtle lg:bg-brand-soft lg:hover:bg-brand-soft" : "hover:bg-subtle",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <UserAvatar
                            src={r.targetOwner?.avatarUrl}
                            name={r.targetOwner?.displayName}
                            alt=""
                            size={40}
                          />
                          <span className="min-w-0">
                            <span
                              lang={locale}
                              className="block text-overline text-faint uppercase [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
                            >
                              {t(TARGET_LABEL[r.report.targetType])} · <RelativeTime iso={r.report.createdAt} />
                            </span>
                            <span className="block truncate text-body-m text-foreground">
                              {r.targetPreview || r.report.details || `#${r.report.id.slice(0, 8)}`}
                            </span>
                            <span className="block truncate text-caption text-muted-foreground md:hidden">
                              @{r.targetOwner?.username ?? "—"} · @{r.reporter?.username ?? "—"}
                            </span>
                          </span>
                        </span>
                        <span>
                          <ReasonBadge reason={r.report.reason} />
                        </span>
                        <span className="hidden truncate text-body-m text-muted-foreground md:block">
                          @{r.reporter?.username ?? "—"}
                        </span>
                        <span className="hidden truncate text-body-m text-foreground md:block">
                          @{r.targetOwner?.username ?? "—"}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <ListFooter list={list} skeleton={<AdminQueueRowSkeleton />} />
            </>
          )}
        </section>

        <div className="sticky top-14 hidden lg:block">
          {panel(false) ?? (
            <div
              lang={locale}
              className="rounded-[24px] border border-dashed border-line-default p-8 text-center text-body-m text-muted-foreground"
            >
              {t({ en: "Pick a report to review it.", km: "ជ្រើសរបាយការណ៍មួយដើម្បីពិនិត្យ។" })}
            </div>
          )}
        </div>
        {!isDesktop && (
          <Sheet open={sheetOpen && !!selected} onOpenChange={setSheetOpen}>
            <SheetContent
              side="right"
              className="gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[420px]"
            >
              <SheetTitle className="sr-only">{t({ en: "Review report", km: "ពិនិត្យរបាយការណ៍" })}</SheetTitle>
              <SheetDescription className="sr-only">
                {t({ en: "Choose an action for this report", km: "ជ្រើសសកម្មភាពសម្រាប់របាយការណ៍នេះ" })}
              </SheetDescription>
              {panel(true)}
            </SheetContent>
          </Sheet>
        )}
      </div>
    </div>
  )
}

function targetHref(r: AdminReportResponse): string | null {
  const id = r.report.targetId
  switch (r.report.targetType) {
    case "post":
      return `/post/${id}`
    case "reel":
      return `/clips?id=${id}`
    case "user":
      return r.targetOwner ? `/u/${r.targetOwner.username}` : null
    default:
      return null
  }
}

function ReviewPanel({
  item: r,
  inSheet,
  onAct,
  onUnsuspend,
  onSkip,
}: {
  item: AdminReportResponse
  inSheet: boolean
  onAct: (body: ModerationActionRequest) => void
  onUnsuspend: (note: string) => Promise<void>
  onSkip: () => void
}) {
  const { t, locale } = useLocale()
  const rep = r.report
  const reviewed = rep.status === "resolved" || rep.status === "dismissed"
  const [action, setAction] = useState<Action>(rep.reason === "spam" || rep.reason === "false_info" ? "warn" : "remove")
  const [note, setNote] = useState(() => defaultNote(action, rep))
  const [edited, setEdited] = useState(false)
  const [days, setDays] = useState<number | null>(7)
  const [busy, setBusy] = useState(false)
  const href = targetHref(r)
  const sensitive = rep.reason === "nudity"
  const [reveal, setReveal] = useState(!sensitive)
  const needsOwner = action === "warn" || action === "suspend"

  const applyLabel: Record<Action, Copy> = {
    remove: { en: `Remove ${TARGET_LABEL[rep.targetType].en.toLowerCase()}`, km: "ដកចេញ" },
    warn: { en: `Warn @${r.targetOwner?.username ?? "owner"}`, km: "ព្រមាន" },
    suspend: { en: "Suspend account", km: "ផ្អាកគណនី" },
    unsuspend: { en: "Lift suspension", km: "លុបការផ្អាក" },
    dismiss: { en: "Dismiss report", km: "ច្រានចោលរបាយការណ៍" },
  }

  return (
    <section
      aria-label={`#${rep.id}`}
      className={cn(
        "flex animate-fade-in flex-col gap-4 bg-surface p-5",
        inSheet ? "min-h-full pt-14" : "rounded-[24px] border border-line",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="truncate text-title-l text-foreground">
          {t(TARGET_LABEL[rep.targetType])} · #{rep.id.slice(0, 8)}
        </h2>
        <ReasonBadge reason={rep.reason} />
      </div>

      <div className="rounded-[18px] bg-subtle p-3">
        {r.targetOwner ? (
          <Link
            href={`/admin/users/${r.targetOwner.id}`}
            className="flex items-center gap-2 rounded-full text-label-m text-foreground outline-none hover:underline focus-visible:shadow-focus"
          >
            <UserAvatar src={r.targetOwner.avatarUrl} name={r.targetOwner.displayName} alt="" size={28} />
            <span className="min-w-0 truncate">
              @{r.targetOwner.username} · {r.targetOwner.displayName}
            </span>
          </Link>
        ) : (
          <p lang={locale} className="text-label-m text-muted-foreground">
            {t({ en: "The owner’s account no longer exists", km: "គណនីម្ចាស់លែងមានទៀតហើយ" })}
          </p>
        )}
        {r.targetPreview && (
          <div className="relative mt-3">
            <p
              className={cn(
                "text-body-m whitespace-pre-line text-foreground transition-[filter] duration-standard",
                !reveal && "blur-sm select-none",
              )}
            >
              {r.targetPreview}
            </p>
            {!reveal && (
              <button
                type="button"
                lang={locale}
                onClick={() => setReveal(true)}
                className="absolute inset-0 flex items-center justify-center rounded-[12px] text-label-m text-foreground"
              >
                {t({ en: "Sensitive — tap to show", km: "រសើប — ចុចដើម្បីបង្ហាញ" })}
              </button>
            )}
          </div>
        )}
        {href && (
          <Link
            href={href}
            target="_blank"
            lang={locale}
            className="mt-2 inline-flex items-center gap-1 text-label-s text-brand-text hover:underline"
          >
            {t({ en: "Open in Zolie", km: "បើកក្នុង Zolie" })} <ExternalLink className="size-3" />
          </Link>
        )}
      </div>

      {rep.details && (
        <p lang={locale} className="text-body-s text-muted-foreground">
          {t({ en: "Reporter note: ", km: "កំណត់ចំណាំ៖ " })}“{rep.details}”{" "}
          {r.reporter && (
            <Link href={`/admin/users/${r.reporter.id}`} className="text-faint hover:underline">
              — @{r.reporter.username}
            </Link>
          )}
        </p>
      )}
      {!rep.details && r.reporter && (
        <p lang={locale} className="text-body-s text-muted-foreground">
          {t({ en: "Reported by ", km: "រាយការណ៍ដោយ " })}
          <Link href={`/admin/users/${r.reporter.id}`} className="hover:underline">
            @{r.reporter.username}
          </Link>{" "}
          · <RelativeTime iso={rep.createdAt} long />
        </p>
      )}

      {reviewed ? (
        <div className="flex flex-col gap-3">
          <p lang={locale} className="rounded-[14px] bg-success-soft px-3 py-2.5 text-label-m text-success">
            {rep.status === "dismissed"
              ? t({ en: "Dismissed", km: "បានច្រានចោល" })
              : t({ en: "Resolved", km: "បានដោះស្រាយ" })}
            {rep.reviewedAt && (
              <>
                {" · "}
                <RelativeTime iso={rep.reviewedAt} long />
              </>
            )}
            {rep.resolutionNote && <span className="block font-normal text-foreground">“{rep.resolutionNote}”</span>}
          </p>
          {r.targetOwner && <UnsuspendBox onUnsuspend={onUnsuspend} />}
        </div>
      ) : (
        <>
          <div>
            <p id={`action-${rep.id}`} lang={locale} className="mb-2 text-title-s text-foreground">
              {t({ en: "Action", km: "សកម្មភាព" })}
            </p>
            <ToggleGroupPrimitive.Root
              type="single"
              value={action}
              onValueChange={(v) => {
                if (!v) return
                const next = v as Action
                setAction(next)
                if (!edited) setNote(defaultNote(next, rep))
              }}
              aria-labelledby={`action-${rep.id}`}
              className="grid grid-cols-4 gap-1.5"
            >
              {ACTIONS.map((a) => (
                <ToggleGroupPrimitive.Item
                  key={a.value}
                  value={a.value}
                  lang={locale}
                  disabled={(a.value === "warn" || a.value === "suspend") && !r.targetOwner}
                  className="h-9 press rounded-full border border-line-default px-1 text-label-m text-foreground transition-colors duration-micro outline-none hover:bg-subtle focus-visible:shadow-focus disabled:opacity-40 data-[state=on]:border-transparent data-[state=on]:bg-brand data-[state=on]:text-white"
                >
                  {t(a.label)}
                </ToggleGroupPrimitive.Item>
              ))}
            </ToggleGroupPrimitive.Root>
          </div>

          <div className="collapsible" data-collapsed={action !== "suspend"}>
            <div className="min-h-0 overflow-hidden">
              <p lang={locale} className="mb-2 text-label-m">
                {t({ en: "Suspend for", km: "ផ្អាករយៈពេល" })}
              </p>
              <div className="flex flex-wrap gap-1.5 pb-1">
                {SUSPEND_FOR.map((s) => (
                  <Button
                    key={String(s.days)}
                    type="button"
                    size="sm"
                    variant={days === s.days ? "default" : "outline"}
                    aria-pressed={days === s.days}
                    onClick={() => setDays(s.days)}
                    tabIndex={action === "suspend" ? undefined : -1}
                    lang={locale}
                  >
                    {t(s.label)}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor={`note-${rep.id}`} lang={locale} className="mb-1.5 block text-label-m">
              {action === "dismiss"
                ? t({ en: "Internal note (optional)", km: "កំណត់ចំណាំខាងក្នុង (ស្រេចចិត្ត)" })
                : t({ en: "Note", km: "កំណត់ចំណាំ" })}
            </label>
            <Textarea
              id={`note-${rep.id}`}
              value={note}
              maxLength={500}
              onChange={(e) => {
                setNote(e.target.value)
                setEdited(true)
              }}
              className="min-h-[84px] bg-subtle text-body-m"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={onSkip} disabled={busy} lang={locale}>
              {t({ en: "Skip", km: "រំលង" })}
            </Button>
            <Button
              className="flex-1 press"
              lang={locale}
              variant={
                action === "remove" || action === "suspend"
                  ? "destructive"
                  : action === "dismiss"
                    ? "secondary"
                    : "default"
              }
              onClick={() => {
                setBusy(true)
                onAct(actionBody(action, note, days))
              }}
              disabled={busy || (needsOwner && !r.targetOwner)}
            >
              {busy && <Loader2 className="animate-spin" />}
              {t(applyLabel[action])}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

function UnsuspendBox({ onUnsuspend }: { onUnsuspend: (note: string) => Promise<void> }) {
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="outline"
      lang={locale}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        await onUnsuspend("Suspension lifted after review.")
        setBusy(false)
      }}
    >
      {busy && <Loader2 className="animate-spin" />}
      {t({ en: "Lift the owner’s suspension", km: "លុបការផ្អាករបស់ម្ចាស់" })}
    </Button>
  )
}

/** Dashboard numbers (GET /admin/stats, refreshed every minute while visible; same key as the nav badge). */
function StatsBand() {
  const { t, locale } = useLocale()
  const { data } = useApi(["admin-stats"], () => api.admin.stats(), { refreshInterval: 60_000 })
  const tiles: { label: Copy; value: number | undefined; sub?: string }[] = [
    { label: { en: "Open reports", km: "របាយការណ៍បើក" }, value: data?.openReports },
    {
      label: { en: "New accounts today", km: "គណនីថ្មីថ្ងៃនេះ" },
      value: data?.newUsersToday,
      sub: data ? t({ en: `${data.newUsers7d} this week`, km: `${data.newUsers7d} សប្តាហ៍នេះ` }) : undefined,
    },
    { label: { en: "Active in 24h", km: "សកម្មក្នុង ២៤ ម៉ោង" }, value: data?.activeUsers24h },
    { label: { en: "Posts today", km: "ការបង្ហោះថ្ងៃនេះ" }, value: data?.postsToday },
  ]
  return (
    <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((tile, i) => (
        <div
          key={i}
          className="flex h-[76px] flex-col justify-center rounded-[18px] border border-line bg-surface px-4"
        >
          <dt lang={locale} className="truncate text-caption text-muted-foreground">
            {t(tile.label)}
          </dt>
          <dd className="flex items-baseline gap-2">
            {tile.value === undefined ? (
              <Skeleton className="mt-1 h-6 w-12 rounded-full" />
            ) : (
              <span key={tile.value} className="animate-pop text-h3 text-foreground tabular-nums">
                {fullNumber(tile.value)}
              </span>
            )}
            {tile.sub && (
              <span lang={locale} className="truncate text-caption text-faint">
                {tile.sub}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
