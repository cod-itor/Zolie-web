"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Inbox, Loader2, MessageCircle, MessageSquare, Search } from "lucide-react"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"
import { toast } from "sonner"

import { EmptyState } from "@/components/shared/bits"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useMediaQuery } from "@/hooks/use-media-query"
import { moderateReport } from "@/lib/api/mutations"
import { cn } from "@/lib/utils"
import type { ModerationAction, ReportItem, ReportReason } from "@/types/api"

import { REASON_LABEL, ReasonBadge } from "./reason-badge"

const FILTERS: (ReportReason | "ALL")[] = ["ALL", "UNDERAGE", "SCAM", "HARASSMENT", "NUDITY", "SPAM"]

const TARGET_NOUN: Record<ReportItem["targetType"], string> = {
  POST: "post",
  USER: "profile",
  COMMENT: "comment",
  REEL: "clip",
  MESSAGE: "message",
  STORY: "story",
}

const ACTIONS: { value: ModerationAction; label: string }[] = [
  { value: "REMOVE", label: "Remove" },
  { value: "WARN", label: "Warn" },
  { value: "SUSPEND", label: "Suspend" },
  { value: "DISMISS", label: "Dismiss" },
]

function defaultNote(action: ModerationAction, r: ReportItem) {
  const rule = REASON_LABEL[r.reason].toLowerCase()
  switch (action) {
    case "REMOVE":
      return `Note to user: ${REASON_LABEL[r.reason]} content removed under our ${r.reason === "SCAM" ? "fraud" : rule} rules.`
    case "WARN":
      return `Note to user: Your ${TARGET_NOUN[r.targetType]} was reported for ${rule}. Next time it may be removed.`
    case "SUSPEND":
      return `Note to user: Your account is paused for 7 days because of repeated ${rule} reports.`
    case "DISMISS":
      return ""
  }
}

function applyLabel(action: ModerationAction, r: ReportItem) {
  if (action === "REMOVE") return `Apply · remove ${TARGET_NOUN[r.targetType]}`
  if (action === "WARN") return `Apply · warn @${r.owner.username}`
  if (action === "SUSPEND") return "Apply · suspend account"
  return "Dismiss report"
}

/** Report queue with the review panel (Figma: Admin · Report queue). */
export function ReportQueue({
  initial,
  pendingTotal,
  oldestPendingAt,
}: {
  initial: ReportItem[]
  pendingTotal: number
  oldestPendingAt: string
}) {
  const [items, setItems] = useState(initial)
  const [reason, setReason] = useState<ReportReason | "ALL">("ALL")
  const [status, setStatus] = useState<ReportItem["status"]>("PENDING")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(initial.find((r) => r.status === "PENDING")?.id ?? null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const isDesktop = useMediaQuery("(min-width: 1024px)", true)
  const searchRef = useRef<HTMLInputElement>(null)
  const [closed, setClosed] = useState(0)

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

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^[@#]/, "")
    return items.filter(
      (r) =>
        r.status === status &&
        (reason === "ALL" || r.reason === reason) &&
        (!q || r.id.includes(q) || r.owner.username.includes(q) || r.reporter.includes(q)),
    )
  }, [items, status, reason, query])

  const selected = items.find((r) => r.id === selectedId) ?? null

  function select(id: string) {
    setSelectedId(id)
    if (!isDesktop) setSheetOpen(true)
  }

  function nextAfter(id: string) {
    const list = visible.filter((r) => r.id !== id)
    const idx = visible.findIndex((r) => r.id === id)
    return list[Math.min(idx, list.length - 1)] ?? null
  }

  function resolve(id: string, action: ModerationAction) {
    const next = nextAfter(id)
    setItems((all) => all.map((r) => (r.id === id ? { ...r, status: "REVIEWED" } : r)))
    setClosed((n) => n + 1)
    setSelectedId(next?.id ?? null)
    if (!next) setSheetOpen(false)
    toast.success(action === "DISMISS" ? `Report #${id} dismissed` : `Report #${id} closed`, {
      action: {
        label: "Undo",
        onClick: () => {
          setItems((all) => all.map((r) => (r.id === id ? { ...r, status: "PENDING" } : r)))
          setClosed((n) => n - 1)
          setSelectedId(id)
        },
      },
    })
  }

  function skip(id: string) {
    const next = nextAfter(id)
    if (next) setSelectedId(next.id)
    else toast("That was the last one in this view")
  }

  const panel = (inSheet: boolean) =>
    selected ? (
      <ReviewPanel key={selected.id} report={selected} inSheet={inSheet} onResolve={resolve} onSkip={skip} />
    ) : null

  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-h1 text-foreground">Report queue</h1>
          <p className="text-body-m text-muted-foreground">
            {pendingTotal - closed} pending · oldest <RelativeTime iso={oldestPendingAt} long />
          </p>
        </div>
        <div className="relative w-full sm:w-[340px]">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <label htmlFor="queue-search" className="sr-only">
            Search by user or report ID
          </label>
          <input
            ref={searchRef}
            id="queue-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by user or ID"
            className="h-11 w-full rounded-full border border-line-default bg-surface pr-12 pl-11 text-body-m text-foreground outline-none placeholder:text-faint focus-visible:border-ring focus-visible:shadow-focus"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-[6px] border border-line-default px-1.5 text-label-s text-muted-foreground sm:block">
            /
          </kbd>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by reason"
          className="-mx-4 scrollbar-none flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
        >
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={reason === f}
              onClick={() => setReason(f)}
              className={cn(
                "h-9 shrink-0 rounded-full border px-3.5 text-label-l whitespace-nowrap transition-colors outline-none focus-visible:shadow-focus",
                reason === f
                  ? "border-transparent bg-brand text-white"
                  : "border-line-default bg-surface text-foreground hover:bg-subtle",
              )}
            >
              {f === "ALL" ? "All reasons" : REASON_LABEL[f]}
            </button>
          ))}
        </div>
        <ToggleGroupPrimitive.Root
          type="single"
          value={status}
          onValueChange={(v) => v && setStatus(v as ReportItem["status"])}
          aria-label="Status"
          className="flex gap-1"
        >
          {(["PENDING", "REVIEWED"] as const).map((s) => (
            <ToggleGroupPrimitive.Item
              key={s}
              value={s}
              className="h-9 rounded-full px-4 text-label-l text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:shadow-focus data-[state=on]:bg-brand data-[state=on]:text-white"
            >
              {s === "PENDING" ? "Pending" : "Reviewed"}
            </ToggleGroupPrimitive.Item>
          ))}
        </ToggleGroupPrimitive.Root>
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <section aria-label="Reports" className="overflow-hidden rounded-[20px] border border-line bg-surface">
          <div
            aria-hidden="true"
            className="hidden grid-cols-[minmax(0,2fr)_110px_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-line bg-subtle/60 px-4 py-3 text-label-m text-muted-foreground md:grid"
          >
            <span>Target</span>
            <span>Reason</span>
            <span>Reporter</span>
            <span>Owner</span>
          </div>
          {visible.length === 0 ? (
            <EmptyState
              icon={<Inbox />}
              title={status === "PENDING" ? "Nothing to review here" : "No reviewed reports yet"}
              description={
                query || reason !== "ALL"
                  ? "Try another reason or clear the search."
                  : "New reports will show up here as they come in."
              }
              action={
                query || reason !== "ALL" ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("")
                      setReason("ALL")
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul>
              {visible.map((r) => {
                const active = r.id === selectedId
                return (
                  <li key={r.id} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      onClick={() => select(r.id)}
                      aria-current={active ? "true" : undefined}
                      aria-label={`Report ${r.id}: ${TARGET_NOUN[r.targetType]} ${r.targetLabel}, ${REASON_LABEL[r.reason]}, reported by @${r.reporter}, owner @${r.owner.username}`}
                      className={cn(
                        "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors outline-none focus-visible:bg-hover md:grid-cols-[minmax(0,2fr)_110px_minmax(0,1fr)_minmax(0,1fr)]",
                        active ? "hover:bg-subtle lg:bg-brand-soft lg:hover:bg-brand-soft" : "hover:bg-subtle",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <TargetThumb report={r} />
                        <span className="min-w-0">
                          <span className="block text-overline text-faint uppercase">{r.targetType}</span>
                          <span className="block truncate text-body-m text-foreground">{r.targetLabel}</span>
                          <span className="block truncate text-caption text-muted-foreground md:hidden">
                            @{r.owner.username} · by @{r.reporter}
                          </span>
                        </span>
                      </span>
                      <span>
                        <ReasonBadge reason={r.reason} />
                      </span>
                      <span className="hidden truncate text-body-m text-muted-foreground md:block">@{r.reporter}</span>
                      <span className="hidden truncate text-body-m text-foreground md:block">@{r.owner.username}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* ≥1024px: panel beside the list. Smaller screens: the same panel in a sheet. */}
        <div className="sticky top-7 hidden lg:block">
          {panel(false) ?? (
            <div className="rounded-[24px] border border-dashed border-line-default p-8 text-center text-body-m text-muted-foreground">
              Pick a report to review it.
            </div>
          )}
        </div>
        {!isDesktop && (
          <Sheet open={sheetOpen && !!selected} onOpenChange={setSheetOpen}>
            <SheetContent
              side="right"
              className="gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[420px]"
            >
              <SheetTitle className="sr-only">Review report</SheetTitle>
              <SheetDescription className="sr-only">Choose an action for this report</SheetDescription>
              {panel(true)}
            </SheetContent>
          </Sheet>
        )}
      </div>
    </div>
  )
}

function TargetThumb({ report: r }: { report: ReportItem }) {
  if (r.targetThumbUrl) {
    return (
      <Image
        src={r.targetThumbUrl}
        alt=""
        width={40}
        height={40}
        className={cn(
          "size-10 shrink-0 object-cover",
          r.targetType === "USER" ? "rounded-full" : "rounded-[10px]",
          r.reason === "NUDITY" && "blur-[3px]",
        )}
      />
    )
  }
  const Icon = r.targetType === "MESSAGE" ? MessageSquare : MessageCircle
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-subtle text-muted-foreground">
      <Icon className="size-[18px]" aria-hidden="true" />
    </span>
  )
}

function ReviewPanel({
  report: r,
  inSheet,
  onResolve,
  onSkip,
}: {
  report: ReportItem
  inSheet: boolean
  onResolve: (id: string, action: ModerationAction) => void
  onSkip: (id: string) => void
}) {
  const reviewed = r.status === "REVIEWED"
  const [action, setAction] = useState<ModerationAction>(
    r.reason === "SPAM" || r.reason === "FALSE_INFO" ? "WARN" : "REMOVE",
  )
  const [note, setNote] = useState(() => defaultNote(action, r))
  const [edited, setEdited] = useState(false)
  const [busy, setBusy] = useState(false)
  const hidden = r.reason === "NUDITY"

  async function apply() {
    setBusy(true)
    try {
      await moderateReport(r.id, action, note)
      onResolve(r.id, action)
    } catch {
      toast.error("Couldn’t apply that. Try again.")
      setBusy(false)
    }
  }

  return (
    <section
      aria-label={`Report #${r.id}`}
      className={cn(
        "flex flex-col gap-4 bg-surface p-5",
        inSheet ? "min-h-full pt-14" : "rounded-[24px] border border-line",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-title-l text-foreground">Report #{r.id}</h2>
        <ReasonBadge reason={r.reason} />
      </div>

      <div className="rounded-[18px] bg-subtle p-3">
        <Link
          href={`/admin/accounts/${r.ownerAccountId}`}
          className="flex items-center gap-2 rounded-full text-label-m text-foreground outline-none hover:underline focus-visible:shadow-focus"
        >
          <UserAvatar src={r.owner.avatarUrl} alt="" size={28} />
          <span className="min-w-0 truncate">
            @{r.owner.username} · {r.ownerReportsThisWeek} report{r.ownerReportsThisWeek === 1 ? "" : "s"} this week
          </span>
        </Link>
        {r.targetThumbUrl && r.targetType !== "USER" && (
          <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-[12px]">
            <Image
              src={r.targetThumbUrl}
              alt="Reported content"
              fill
              sizes="360px"
              className={cn("object-cover", hidden && "scale-110 blur-xl")}
            />
            {hidden && (
              <span className="absolute inset-0 flex items-center justify-center text-label-m text-white">
                Hidden — sensitive
              </span>
            )}
          </div>
        )}
        {r.content && <p className="mt-3 text-body-m text-foreground">{r.content}</p>}
      </div>

      {r.note && (
        <p className="text-body-s text-muted-foreground">
          Reporter note: “{r.note}” <span className="text-faint">— @{r.reporter}</span>
        </p>
      )}

      {reviewed ? (
        <p className="rounded-[14px] bg-success-soft px-3 py-2.5 text-label-m text-success">
          Already reviewed. Nothing more to do here.
        </p>
      ) : (
        <>
          <div>
            <p id={`action-${r.id}`} className="mb-2 text-title-s text-foreground">
              Action
            </p>
            <ToggleGroupPrimitive.Root
              type="single"
              value={action}
              onValueChange={(v) => {
                if (!v) return
                const next = v as ModerationAction
                setAction(next)
                if (!edited) setNote(defaultNote(next, r))
              }}
              aria-labelledby={`action-${r.id}`}
              className="grid grid-cols-4 gap-1.5"
            >
              {ACTIONS.map((a) => (
                <ToggleGroupPrimitive.Item
                  key={a.value}
                  value={a.value}
                  className="h-9 rounded-full border border-line-default px-1 text-label-m text-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus data-[state=on]:border-transparent data-[state=on]:bg-brand data-[state=on]:text-white"
                >
                  {a.label}
                </ToggleGroupPrimitive.Item>
              ))}
            </ToggleGroupPrimitive.Root>
          </div>

          {action !== "DISMISS" && (
            <div>
              <label htmlFor={`note-${r.id}`} className="sr-only">
                Note to the user
              </label>
              <Textarea
                id={`note-${r.id}`}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value)
                  setEdited(true)
                }}
                className="min-h-[84px] bg-subtle text-body-m"
              />
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onSkip(r.id)} disabled={busy}>
              Skip
            </Button>
            <Button
              className="flex-1"
              variant={
                action === "REMOVE" || action === "SUSPEND"
                  ? "destructive"
                  : action === "DISMISS"
                    ? "secondary"
                    : "default"
              }
              onClick={() => void apply()}
              disabled={busy}
            >
              {busy && <Loader2 className="animate-spin" />}
              {applyLabel(action, r)}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
