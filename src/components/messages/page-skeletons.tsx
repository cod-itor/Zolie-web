/**
 * Skeletons for the messages + notifications pages. Each full-page skeleton renders exactly what the
 * page shows with nothing cached, wrapper included, and the live views render the SAME pieces while
 * loading — so the app-gate skeleton (hard reload) and a view's own first load swap with zero shift.
 * Layout primitives only: no SWR, no session, no params.
 */
import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail, RailSkeleton } from "@/components/layout/page-columns"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/** A text line: the box has the real line height, the bar sits inside it */
function Line({ h = "h-5", bar = "h-3.5", w, className }: { h?: string; bar?: string; w: string; className?: string }) {
  return (
    <span className={cn("flex items-center", h, className)}>
      <Skeleton className={cn("rounded-full", bar, w)} />
    </span>
  )
}

// ── Inbox pieces ───────────────────────────────────────────────────

/** Notes row (same box as NotesRow: 120 px items, bubble + 60 px avatar + label) */
export function NotesRowSkeleton() {
  return (
    <ul className="mt-3 flex items-end gap-1 overflow-hidden px-3 pt-1 pb-1" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="flex w-[120px] shrink-0 flex-col items-center px-1 pt-1 pb-1">
          <Skeleton className="mb-1.5 h-[30px] w-full rounded-[14px]" />
          <Skeleton className="size-[60px] rounded-full" />
          <Line h="h-4 mt-1" bar="h-3" w="w-12" />
        </li>
      ))}
    </ul>
  )
}

/** Conversation rows (ConversationRow: px-3 py-3, 48 px avatar, title + preview lines) */
export function ConversationRowsSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-3 py-3">
          <Skeleton className="size-12 shrink-0 rounded-full" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2">
              <Line w={i % 2 ? "w-28" : "w-36"} />
              <Line bar="h-3" w="w-8" className="ml-auto" />
            </span>
            <Line h="mt-0.5 h-[18px]" bar="h-3" w={i % 3 ? "w-44" : "w-52"} />
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Inbox column content (header, search, notes, folder tabs, rows) — what ConversationList shows */
export function InboxColumnSkeleton() {
  return (
    <div className="flex h-full flex-col" aria-busy="true">
      <div className="flex items-center justify-between px-5 pt-6 pb-3 md:pr-16 lg:pr-5">
        <Line h="h-9" bar="h-7" w="w-36" />
        <div className="flex gap-2">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </div>
      <div className="px-4">
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
      <NotesRowSkeleton />
      <div className="mx-4 mt-3 mb-2">
        <Skeleton className="h-9 w-full rounded-full" />
      </div>
      <div className="flex-1 overflow-hidden px-2.5 pb-4">
        <ConversationRowsSkeleton />
      </div>
    </div>
  )
}

/** The left pane wrapper (same classes as MessagesPane) */
function InboxPane({ hideOnPhone }: { hideOnPhone?: boolean }) {
  return (
    <div
      className={cn(
        "h-dvh w-full shrink-0 border-line bg-surface pb-24 md:pb-0 lg:w-[380px] lg:border-r",
        hideOnPhone ? "hidden lg:block" : "block",
      )}
    >
      <InboxColumnSkeleton />
    </div>
  )
}

// ── Thread pieces ──────────────────────────────────────────────────

const BUBBLES: ["start" | "end", string, string][] = [
  ["start", "w-48", "h-11"],
  ["start", "w-64", "h-16"],
  ["end", "w-40", "h-11"],
  ["start", "w-56", "h-11"],
  ["end", "w-72", "h-16"],
  ["end", "w-32", "h-11"],
]

/** Message bubbles alternating left / right (left ones with an avatar), max 760 px like the thread */
export function ThreadBubblesSkeleton({ count = BUBBLES.length }: { count?: number }) {
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-3" aria-busy="true">
      {BUBBLES.slice(0, count).map(([side, w, h], i) => (
        <div key={i} className={cn("flex items-end gap-2", side === "end" && "justify-end")}>
          {side === "start" && <Skeleton className="size-7 shrink-0 rounded-full" />}
          <Skeleton
            className={cn("max-w-[82%] rounded-[20px]", side === "end" ? "rounded-br-[6px]" : "rounded-bl-[6px]", w, h)}
          />
        </div>
      ))}
    </div>
  )
}

/** Thread header body while the conversation loads (avatar + name + status) */
export function ThreadHeaderSkeleton({ size = 44 }: { size?: number }) {
  return (
    <div className="flex flex-1 items-center gap-3" aria-busy="true">
      <Skeleton className="shrink-0 rounded-full" style={{ width: size, height: size }} />
      <div className="flex flex-col">
        <Line h="h-6" w="w-32" />
        <Line h="h-4" bar="h-3" w="w-20" />
      </div>
    </div>
  )
}

/** Composer bar (photo, mic, input, send) — same box as the real one */
export function ComposerSkeleton() {
  return (
    <div
      className="flex shrink-0 items-end gap-1 border-t border-line bg-surface px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-5"
      aria-hidden="true"
    >
      <Skeleton className="size-10 rounded-full" />
      <Skeleton className="size-10 rounded-full" />
      <Skeleton className="h-11 min-w-0 flex-1 rounded-[22px]" />
      <Skeleton className="ml-1 size-10 rounded-full" />
    </div>
  )
}

/** Right pane of /messages/[id]: header, bubbles, composer */
function ThreadPaneSkeleton() {
  return (
    <div className="flex h-dvh min-w-0 flex-1">
      <section className="flex min-w-0 flex-1 flex-col bg-background">
        <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-5 md:pr-16">
          <Skeleton className="size-10 shrink-0 rounded-full lg:hidden" />
          <ThreadHeaderSkeleton />
        </header>
        <div className="relative min-h-0 flex-1 overflow-hidden px-3 py-5 md:px-6">
          <div className="min-h-6" />
          <ThreadBubblesSkeleton />
        </div>
        <ComposerSkeleton />
      </section>
    </div>
  )
}

/** Header row of the secondary message pages (requests, new) */
function PaneHeader() {
  return (
    <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-5 md:pr-16">
      <Skeleton className="size-10 shrink-0 rounded-full lg:hidden" />
      <Line h="h-7" bar="h-5" w="w-48" />
    </header>
  )
}

// ── Full pages ─────────────────────────────────────────────────────

/** /messages with nothing cached */
export function InboxSkeleton() {
  return (
    <main className="flex h-dvh overflow-hidden">
      <InboxPane />
      <div className="hidden flex-1 lg:block" />
    </main>
  )
}

/** /messages/[id] with nothing cached */
export function ThreadSkeleton() {
  return (
    <main className="flex h-dvh overflow-hidden">
      <InboxPane hideOnPhone />
      <ThreadPaneSkeleton />
    </main>
  )
}

/** Request cards (RequestsView: rounded-[20px] cards, avatar + name, preview, 3 buttons) */
export function RequestCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className="mt-4 flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="rounded-[20px] border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex flex-col">
              <Line w="w-32" />
              <Line h="h-4" bar="h-3" w="w-24" />
            </div>
          </div>
          <Skeleton className="mt-3 h-11 w-full rounded-[14px]" />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Skeleton className="h-10 rounded-full" />
            <Skeleton className="h-10 rounded-full" />
            <Skeleton className="h-10 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** /messages/requests with nothing cached */
export function RequestsSkeleton() {
  return (
    <main className="flex h-dvh overflow-hidden">
      <InboxPane hideOnPhone />
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <PaneHeader />
        <div className="mx-auto w-full max-w-[640px] p-5">
          <Skeleton className="h-[76px] w-full rounded-[18px]" />
          <RequestCardsSkeleton />
        </div>
      </div>
    </main>
  )
}

/** People list rows (UserPicker / SuggestedPeople: 44 px avatar, name + @username) */
export function PeopleRowsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="flex flex-col" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <span className="flex flex-col">
            <Line w={i % 2 ? "w-28" : "w-36"} />
            <Line h="h-4" bar="h-3" w="w-24" />
          </span>
        </li>
      ))}
    </ul>
  )
}

/** /messages/new with nothing cached */
export function NewChatSkeleton() {
  return (
    <main className="flex h-dvh overflow-hidden">
      <InboxPane hideOnPhone />
      <div className="flex h-dvh min-w-0 flex-1 flex-col">
        <PaneHeader />
        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col gap-3 p-4 md:p-6">
          <Skeleton className="h-11 w-full rounded-full" />
          <PeopleRowsSkeleton />
        </div>
      </div>
    </main>
  )
}

// ── Notifications ──────────────────────────────────────────────────

/** One notifications group card (Group: rounded-[24px] p-2, overline, rows px-3 py-3 with 48 px avatars) */
export function NotificationRowsSkeleton({ count = 7 }: { count?: number }) {
  return (
    <section className="mt-5 rounded-[24px] border border-line bg-surface p-2" aria-busy="true">
      <Line h="h-4" bar="h-2.5" w="w-12" className="mx-3 mt-3 mb-2" />
      <ul className="flex flex-col gap-1">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className="flex items-center gap-3 px-3 py-3">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <span className="flex min-w-0 flex-1 flex-col">
              <Line h="h-6" w={i % 2 ? "w-3/5" : "w-4/5"} />
              <Line h="h-4" bar="h-3" w="w-16" />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Rows of the bell dropdown (same shape as the shell's loading fallback: 40 px avatar + one line) */
export function DropdownRowsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3 p-2" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-3.5 flex-1 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** /notifications with nothing cached */
export function NotificationsSkeleton() {
  return (
    <>
      <MobileHeader title={<Line h="h-7" bar="h-5" w="w-36" />} backHref="/home" />
      <PageWithRail rail={<RailSkeleton />}>
        <div className="hidden items-center justify-between gap-3 md:flex">
          <Line h="h-11" bar="h-8" w="w-56" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-32 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </div>
        <div className="mt-5 flex gap-1.5 overflow-hidden">
          {["w-14", "w-16", "w-24", "w-20", "w-24", "w-16"].map((w, i) => (
            <Skeleton key={i} className={cn("h-9 shrink-0 rounded-full", w)} />
          ))}
        </div>
        <NotificationRowsSkeleton />
      </PageWithRail>
    </>
  )
}
