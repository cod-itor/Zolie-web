/**
 * Full-page skeletons for area E (events, Sneh, admin). Each one is exactly what the page shows with
 * nothing cached, wrapper included, so the swap to real content has zero layout shift. Only Skeleton
 * and layout primitives here: no SWR, no session, no params. The views use the same body parts while
 * their data loads, and the app gate / admin layout use the full-page versions during session restore.
 */
import { PageColumn, PageWithRail } from "@/components/layout/page-columns"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** Phone top bar (MobileHeader with a back button); hidden from md up like the real one. */
export function MobileHeaderSkeleton() {
  return (
    <div
      className="sticky top-0 z-30 flex h-[60px] items-center gap-3 bg-background/90 px-2 md:hidden"
      aria-hidden="true"
    >
      <Skeleton className="size-11 rounded-full" />
      <Skeleton className="h-6 w-36 rounded-full" />
    </div>
  )
}

// ── Events ────────────────────────────────────────────────────────────

export function EventCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-2 pb-3" aria-hidden="true">
      <div className="relative aspect-[253/143] overflow-hidden rounded-[18px]">
        <Skeleton className="absolute inset-0 rounded-[18px]" />
        <span className="absolute top-2.5 left-2.5 h-[50px] w-11 rounded-[12px] bg-surface/80" />
      </div>
      <div className="flex flex-col gap-1.5 px-1.5">
        <Skeleton className="my-0.5 h-5 w-3/4 rounded-full" />
        <Skeleton className="my-[3px] h-3.5 w-1/2 rounded-full" />
        <Skeleton className="my-[3px] h-3.5 w-2/3 rounded-full" />
        <Skeleton className="my-px h-5 w-1/3 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 px-1.5">
        <Skeleton className="h-10 rounded-full" />
        <Skeleton className="h-10 rounded-full" />
      </div>
    </div>
  )
}

/** The card grid (list body) — also used by EventsView while the first page loads. */
export function EventsGridSkeleton({ count = 4, className = "mt-5" }: { count?: number; className?: string }) {
  return (
    <ul className={cn("grid gap-4 sm:grid-cols-2", className)} aria-busy="true">
      {range(count).map((i) => (
        <li key={i}>
          <EventCardSkeleton />
        </li>
      ))}
    </ul>
  )
}

function EventsHeaderSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex flex-wrap items-start gap-3">
        <div className="mr-auto">
          <Skeleton className="mb-1 hidden h-9 w-52 rounded-full md:block" />
          <Skeleton className="mt-1 h-4 w-60 rounded-full" />
        </div>
        <Skeleton className="h-10 w-40 rounded-full" />
      </div>
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-11 w-44 rounded-full md:h-10" />
        <Skeleton className="h-11 w-36 rounded-full md:h-10" />
      </div>
      <div className="mt-3 flex gap-2 overflow-hidden">
        {[110, 92, 88, 96, 92, 120, 84].map((w, i) => (
          <Skeleton key={i} className="h-11 shrink-0 rounded-full md:h-9" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

export function EventsRailSkeleton() {
  return (
    <>
      <section className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-6 w-32 rounded-full" />
        {range(2).map((i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <Skeleton className="h-[46px] w-11 rounded-[12px]" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-3/4 rounded-full" />
              <Skeleton className="h-3 w-1/3 rounded-full" />
            </div>
          </div>
        ))}
      </section>
      <Skeleton className="h-[156px] rounded-[24px]" />
    </>
  )
}

/** /events */
export function EventsSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <PageWithRail rail={<EventsRailSkeleton />}>
        <EventsHeaderSkeleton />
        <EventsGridSkeleton />
      </PageWithRail>
    </>
  )
}

/** Event page body (inside the page’s <main>) — also used by EventDetail while loading. */
export function EventDetailBodySkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="aspect-[16/9] rounded-[28px] sm:aspect-[960/380]" />
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-10 w-2/3 rounded-full md:h-14" />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-4">
            {range(3).map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className={cn("size-11", i === 2 ? "rounded-full" : "rounded-[12px]")} />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-1/2 rounded-full" />
                  <Skeleton className="h-3 w-1/3 rounded-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-4 w-full rounded-full" />
            <Skeleton className="h-4 w-11/12 rounded-full" />
            <Skeleton className="h-4 w-2/3 rounded-full" />
          </div>
          <Skeleton className="h-[180px] rounded-[24px]" />
        </div>
        <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-5">
          <div className="flex gap-6">
            {range(2).map((i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <Skeleton className="h-7 w-12 rounded-full" />
                <Skeleton className="h-3 w-16 rounded-full" />
              </div>
            ))}
          </div>
          <div className="hidden grid-cols-2 gap-2 lg:grid">
            <Skeleton className="h-12 rounded-full" />
            <Skeleton className="h-12 rounded-full" />
          </div>
          <Skeleton className="h-5 w-2/3 rounded-full" />
          <Skeleton className="h-10 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/** /events/[id] */
export function EventDetailSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <main className="mx-auto max-w-[960px] px-4 pt-2 pb-36 md:px-8 md:pt-7 lg:pb-12">
        <EventDetailBodySkeleton />
      </main>
    </>
  )
}

/** Host / edit form body — also used by the edit view while the event loads. */
export function EventFormBodySkeleton() {
  return (
    <div className="flex flex-col gap-8 xl:flex-row xl:items-start" aria-busy="true">
      <div className="min-w-0 flex-1">
        <div className="mb-5 hidden items-center gap-3 md:flex">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-8 w-48 rounded-full" />
        </div>
        <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
          <Skeleton className="aspect-[16/6] rounded-[20px]" />
          {[0, 1].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-28 rounded-full" />
              <Skeleton className="h-12 rounded-md" />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {range(7).map((i) => (
              <Skeleton key={i} className="h-10 w-28 rounded-full" />
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-[76px] rounded-md" />
            <Skeleton className="h-[76px] rounded-md" />
          </div>
          <Skeleton className="h-[120px] rounded-md" />
        </div>
      </div>
      <div className="w-full xl:w-[300px]">
        <Skeleton className="mb-3 h-6 w-24 rounded-full" />
        <EventCardSkeleton />
      </div>
    </div>
  )
}

/** /events/new and /events/[id]/edit */
export function EventFormSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <main className="mx-auto max-w-[1040px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <EventFormBodySkeleton />
      </main>
    </>
  )
}

// ── Sneh ──────────────────────────────────────────────────────────────

/** Sneh title + tab row (the real SnehHeader renders instantly; this is for the full-page version). */
export function SnehHeaderSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-[14px]" />
        <div className="mr-auto flex flex-col gap-1.5">
          <Skeleton className="h-7 w-36 rounded-full" />
          <Skeleton className="h-4 w-56 rounded-full" />
        </div>
        <Skeleton className="size-10 rounded-full" />
      </div>
      <div className="mt-5 flex gap-1.5 overflow-hidden">
        {[132, 100, 96, 150].map((w, i) => (
          <Skeleton key={i} className="h-10 shrink-0 rounded-full" style={{ width: w }} />
        ))}
      </div>
    </div>
  )
}

export function SnehCardSkeleton() {
  return (
    <div
      className="flex w-full max-w-[460px] flex-col gap-3 rounded-[28px] border border-line bg-surface p-2.5"
      aria-busy="true"
    >
      <Skeleton className="aspect-[440/500] rounded-[22px]" />
      <Skeleton className="h-[84px] rounded-[20px]" />
      <div className="flex gap-3 p-1.5 pt-0">
        <Skeleton className="size-14 rounded-full" />
        <Skeleton className="h-14 flex-1 rounded-full" />
        <Skeleton className="size-14 rounded-full" />
      </div>
    </div>
  )
}

/** Picks body: the picks bar + one card. */
export function SnehPicksBodySkeleton() {
  return (
    <div aria-busy="true">
      <div className="mt-5 flex h-[46px] items-center gap-4 rounded-[20px] border border-line bg-surface px-4">
        <div className="flex gap-1.5">
          {range(5).map((i) => (
            <Skeleton key={i} className="h-1.5 w-6 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-3.5 w-40 rounded-full" />
      </div>
      <div className="mt-5 flex justify-center">
        <SnehCardSkeleton />
      </div>
    </div>
  )
}

export function SnehRailSkeleton() {
  return (
    <>
      <section className="flex flex-col gap-3.5" aria-hidden="true">
        <Skeleton className="h-6 w-32 rounded-full" />
        <div className="flex gap-3">
          {range(4).map((i) => (
            <div key={i} className="flex w-[68px] flex-col items-center gap-1.5">
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="h-3 w-12 rounded-full" />
            </div>
          ))}
        </div>
      </section>
      <Skeleton className="h-[132px] rounded-[24px]" />
    </>
  )
}

/** /sneh */
export function SnehSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <PageWithRail rail={<SnehRailSkeleton />}>
        <SnehHeaderSkeleton />
        <SnehPicksBodySkeleton />
      </PageWithRail>
    </>
  )
}

/** Likes grid (tiles + buttons). */
export function SnehLikesGridSkeleton({ count = 6, className = "mt-4" }: { count?: number; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3", className)} aria-busy="true">
      {range(count).map((i) => (
        <li key={i} className="overflow-hidden rounded-[24px] border border-line bg-surface">
          <Skeleton className="aspect-[4/5] rounded-none" />
          <div className="flex gap-1.5 p-2">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-10 flex-1 rounded-full" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Likes body: intro line + tabs + grid. */
export function SnehLikesBodySkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="mt-5 h-4 w-4/5 rounded-full" />
      <Skeleton className="mt-4 h-9 w-full max-w-[320px] rounded-full" />
      <SnehLikesGridSkeleton />
    </div>
  )
}

/** /sneh/likes */
export function SnehLikesSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <PageWithRail rail={<SnehRailSkeleton />}>
        <SnehHeaderSkeleton />
        <SnehLikesBodySkeleton />
      </PageWithRail>
    </>
  )
}

/** Matches rows. */
export function SnehMatchesBodySkeleton({ count = 4, className = "mt-5" }: { count?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)} aria-busy="true">
      {range(count).map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-[24px] border border-line bg-surface p-4">
          <Skeleton className="size-16 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40 rounded-full" />
            <Skeleton className="h-3 w-56 max-w-full rounded-full" />
          </div>
          <Skeleton className="h-10 w-10 rounded-full sm:w-28" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** /sneh/matches */
export function SnehMatchesSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <PageWithRail rail={<SnehRailSkeleton />}>
        <SnehHeaderSkeleton />
        <SnehMatchesBodySkeleton />
      </PageWithRail>
    </>
  )
}

/** My dating profile body: preview card + edit list + status. */
export function SnehProfileBodySkeleton() {
  return (
    <div aria-busy="true">
      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-6 w-40 self-start rounded-full" />
          <SnehCardSkeleton />
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1 rounded-[24px] border border-line bg-surface p-2">
            <Skeleton className="mx-3 mt-3 mb-2 h-6 w-32 rounded-full" />
            {range(4).map((i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-3">
                <Skeleton className="size-10 rounded-full" />
                <Skeleton className="h-4 w-44 rounded-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-[74px] rounded-[24px]" />
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2.5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
        <Skeleton className="h-7 w-36 rounded-full" />
        <Skeleton className="mb-2 h-4 w-60 rounded-full" />
        {range(3).map((i) => (
          <Skeleton key={i} className="h-[74px] rounded-[18px]" />
        ))}
      </div>
    </div>
  )
}

/** /sneh/profile */
export function SnehProfileSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <PageColumn width="max-w-[880px]">
        <SnehHeaderSkeleton />
        <SnehProfileBodySkeleton />
      </PageColumn>
    </>
  )
}

// ── Admin ─────────────────────────────────────────────────────────────

/** Report queue body. */
export function AdminReportsBodySkeleton() {
  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7" aria-busy="true">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-56 rounded-full" />
          <Skeleton className="h-4 w-40 rounded-full" />
        </div>
        <Skeleton className="h-11 w-full rounded-full sm:w-[340px]" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {range(4).map((i) => (
          <Skeleton key={i} className="h-[76px] rounded-[18px]" />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-hidden">
          {[96, 92, 64, 104, 80, 64, 64].map((w, i) => (
            <Skeleton key={i} className="h-9 shrink-0 rounded-full" style={{ width: w }} />
          ))}
        </div>
        <div className="flex gap-1.5">
          {[64, 92, 88, 92].map((w, i) => (
            <Skeleton key={i} className="h-9 rounded-full" style={{ width: w }} />
          ))}
        </div>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px]">
        <AdminQueueRowsSkeleton />
        <Skeleton className="hidden h-[520px] rounded-[24px] lg:block" />
      </div>
    </div>
  )
}

export function AdminQueueRowSkeleton() {
  return (
    <div className="flex items-center gap-3 border-t border-line px-4 py-3">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3 w-24 rounded-full" />
        <Skeleton className="h-3.5 w-3/5 rounded-full" />
      </div>
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
  )
}

/** One attendee row (guest list load-more). */
export function PersonRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <Skeleton className="size-10 rounded-full" />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3.5 w-32 rounded-full" />
        <Skeleton className="h-3 w-20 rounded-full" />
      </div>
    </div>
  )
}

export function AdminQueueRowsSkeleton() {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
      <div className="hidden h-[45px] border-b border-line bg-subtle/60 md:block" />
      <div className="flex flex-col gap-1 p-2">
        {range(6).map((i) => (
          <div key={i} className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-24 rounded-full" />
              <Skeleton className="h-3.5 w-3/5 rounded-full" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Account review body. */
export function AdminUserBodySkeleton() {
  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7" aria-busy="true">
      <Skeleton className="mb-4 h-5 w-32 rounded-full" />
      <div className="flex flex-col gap-5 rounded-[24px] border border-line bg-surface p-5 md:flex-row md:items-center">
        <Skeleton className="size-[72px] rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-8 w-48 rounded-full" />
          <Skeleton className="h-4 w-3/4 rounded-full" />
          <div className="mt-1 flex gap-2">
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-2 md:w-[220px]">
          <Skeleton className="h-10 rounded-full" />
        </div>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_360px]">
        <Skeleton className="h-[260px] rounded-[24px]" />
        <Skeleton className="h-[200px] rounded-[24px]" />
      </div>
    </div>
  )
}

/** Admin shell chrome: thin ink staff band, light left nav (≥1024px) or top bar + tab row below. */
export function AdminShellSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true">
      <div className="h-9 bg-ink" />
      <div className="lg:flex">
        <div className="hidden h-[calc(100dvh-2.25rem)] w-[240px] shrink-0 flex-col gap-6 border-r border-line bg-surface px-3 pt-5 lg:flex">
          <div className="flex items-center gap-3 px-2">
            <Skeleton className="size-9 rounded-[10px]" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-14 rounded-full" />
              <Skeleton className="h-3 w-24 rounded-full" />
            </div>
          </div>
          <Skeleton className="h-10 rounded-[12px]" />
        </div>
        <div className="border-b border-line bg-surface lg:hidden">
          <div className="flex h-14 items-center gap-3 px-4">
            <Skeleton className="size-9 rounded-[10px]" />
            <Skeleton className="h-4 w-24 rounded-full" />
          </div>
          <div className="px-3 pb-2">
            <Skeleton className="h-11 w-36 rounded-[12px]" />
          </div>
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}

/** Admin session restore: shell + the page’s body (report queue by default). */
export function AdminSkeleton({ page = "reports" }: { page?: "reports" | "user" | "users" | "actions" }) {
  return (
    <AdminShellSkeleton>
      {page === "user" ? (
        <AdminUserBodySkeleton />
      ) : page === "users" || page === "actions" ? (
        <AdminListBodySkeleton />
      ) : (
        <AdminReportsBodySkeleton />
      )}
    </AdminShellSkeleton>
  )
}

/** Accounts / Actions log body: title + filter row + rows. */
export function AdminListBodySkeleton() {
  return (
    <div className="px-4 pt-5 pb-12 md:px-8 md:pt-7" aria-busy="true">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Skeleton className="h-9 w-48 rounded-full" />
        <Skeleton className="h-11 w-full rounded-full sm:w-[340px]" />
      </div>
      <div className="mt-5 flex gap-1.5 overflow-hidden">
        {[52, 72, 96, 108, 88].map((w, i) => (
          <Skeleton key={i} className="h-9 shrink-0 rounded-full" style={{ width: w }} />
        ))}
      </div>
      <div className="mt-4">
        <AdminQueueRowsSkeleton />
      </div>
    </div>
  )
}
