/**
 * Full-page first-load skeletons for area A (home, post, search, hashtag, place). Each one renders what the
 * page shows with nothing cached, wrapper included, so the app gate's skeleton (session restore) and the
 * views' own first load hand over without a jump. Layout primitives and <Skeleton> only: no data, no session.
 * The pieces (rows, chips, grids, headers) are exported and reused by the views for their first load.
 */
import { PageWithRail, RailSkeleton } from "@/components/layout/page-columns"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { PostCardSkeleton } from "./skeletons"

// ── Shared bars ────────────────────────────────────────────────────

/** Phone top bar (60px, hidden from md) — the same box as MobileHeader / MobileHomeHeader. */
function MobileBarSkeleton({ home = false }: { home?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="sticky top-0 z-30 flex h-[60px] items-center gap-2 bg-background/90 px-4 backdrop-blur-md md:hidden"
    >
      {home ? (
        <>
          <Skeleton className="h-8 w-28 rounded-full" />
          <div className="flex-1" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="size-9 rounded-full" />
          ))}
        </>
      ) : (
        <>
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </>
      )}
    </div>
  )
}

/** Underline tab row (SegmentedTabs "underline": 44px tabs + 1px border). */
export function TabsSkeleton({ count, className }: { count: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("mt-6 flex border-b border-line", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex h-11 flex-1 items-center justify-center">
          <Skeleton className="h-3.5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Pill tab row (SegmentedTabs "pill": 36px). */
export function PillTabsSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1.5">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
      ))}
    </div>
  )
}

// ── Lists & grids ──────────────────────────────────────────────────

/** One search/discovery row: 48px avatar or icon, two lines, p-2.5 (68px tall). */
export function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-[18px] p-2.5" aria-hidden="true">
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-40 max-w-[60%] rounded-full" />
        <Skeleton className="h-3 w-24 rounded-full" />
      </div>
    </div>
  )
}

/** A card of rows (`bare` = rows only, for inside an existing card). */
export function RowsSkeleton({ count = 5, bare = false }: { count?: number; bare?: boolean }) {
  return (
    <div
      aria-busy="true"
      className={cn("flex flex-col gap-1", !bare && "rounded-[24px] border border-line bg-surface p-2")}
    >
      {Array.from({ length: count }, (_, i) => (
        <RowSkeleton key={i} />
      ))}
    </div>
  )
}

/** Place chips (h-9) as in "Popular places". */
export function ChipsSkeleton({ count = 6 }: { count?: number }) {
  const widths = ["w-24", "w-20", "w-28", "w-24", "w-16", "w-24", "w-20", "w-28"]
  return (
    <div aria-busy="true" className="flex flex-wrap gap-2 px-3 pb-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn("h-9 rounded-full", widths[i % widths.length])} />
      ))}
    </div>
  )
}

/** Square post tiles (2/3 columns) or 9:16 Clip tiles (2/3/4 columns). */
export function GridSkeleton({ count = 9, tall = false }: { count?: number; tall?: boolean }) {
  return (
    <ul
      aria-busy="true"
      className={cn(
        "mt-4 grid",
        tall ? "grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3",
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton className={cn("w-full rounded-[18px]", tall ? "aspect-[9/16]" : "aspect-square")} />
        </li>
      ))}
    </ul>
  )
}

// ── Home ───────────────────────────────────────────────────────────

export function GreetingSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex h-9 items-center">
        <Skeleton className="h-7 w-64 max-w-full rounded-full" />
      </div>
      <div className="mt-0.5 flex h-5 items-center">
        <Skeleton className="h-3 w-40 rounded-full" />
      </div>
    </div>
  )
}

/** Stories row: "Your story" + rings (76px columns, 68px circles), as StoriesStrip renders while loading. */
export function StoriesStripSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("-mx-4 overflow-hidden px-4", className)}>
      <ul className="flex gap-2 py-1">
        {Array.from({ length: 7 }, (_, i) => (
          <li key={i} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5">
            <Skeleton className="size-[68px] rounded-full" />
            <Skeleton className="h-3 w-12 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ComposerSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3.5 rounded-[24px] border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <Skeleton className="h-12 flex-1 rounded-full" />
      </div>
      <div className="flex gap-1.5 overflow-hidden">
        <Skeleton className="h-9 w-32 shrink-0 rounded-full" />
        <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
        <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
      </div>
    </div>
  )
}

export function HomeSkeleton() {
  return (
    <>
      <MobileBarSkeleton home />
      <PageWithRail rail={<RailSkeleton />}>
        <div className="flex flex-col gap-5">
          <div className="hidden md:block">
            <GreetingSkeleton />
          </div>
          <StoriesStripSkeleton className="xl:hidden" />
          <div className="hidden md:block">
            <ComposerSkeleton />
          </div>
          <PostCardSkeleton count={3} />
        </div>
      </PageWithRail>
    </>
  )
}

// ── Post page ──────────────────────────────────────────────────────

export function CommentsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1">
            <Skeleton className="h-[64px] w-full max-w-[85%] rounded-[18px] rounded-tl-[6px]" />
            <div className="flex h-4 items-center px-2">
              <Skeleton className="h-3 w-24 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** The author row above the comments (avatar, name, followers, Follow button). */
export function AuthorRowSkeleton() {
  return (
    <div aria-hidden="true" className="mb-4 flex items-center gap-3 border-b border-line pb-4">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-28 rounded-full" />
        <Skeleton className="h-3 w-20 rounded-full" />
      </div>
      <Skeleton className="h-8 w-20 rounded-full" />
    </div>
  )
}

/** Post + comments columns, as PostDetail lays them out (most posts are someone else's: author row shown). */
export function PostDetailBodySkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
      <PostCardSkeleton />
      <div className="rounded-[24px] border border-line bg-surface p-5" aria-hidden="true">
        <AuthorRowSkeleton />
        <div className="mb-4 flex h-[26px] items-center">
          <Skeleton className="h-4 w-32 rounded-full" />
        </div>
        <CommentsSkeleton count={3} />
        <div className="mt-4 flex items-end gap-2">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <Skeleton className="h-11 flex-1 rounded-[22px]" />
        </div>
      </div>
    </div>
  )
}

export function PostDetailSkeleton() {
  return (
    <>
      <MobileBarSkeleton />
      <main className="mx-auto max-w-[1100px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <PostDetailBodySkeleton />
      </main>
    </>
  )
}

// ── Search ─────────────────────────────────────────────────────────

/** Explore (empty search): chip row, people row, mosaic — as components/search/explore.tsx lays it out. */
export function DiscoverSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-5" aria-hidden="true">
      <div className="-mx-4 flex gap-2 overflow-hidden px-4 py-0.5">
        {["w-24", "w-24", "w-28", "w-24", "w-20", "w-28"].map((w, i) => (
          <Skeleton key={i} className={cn("h-9 shrink-0 rounded-full", w)} />
        ))}
      </div>
      <div className="-mx-4 flex gap-3 overflow-hidden px-4">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex w-[84px] shrink-0 flex-col items-center gap-1.5 p-1">
            <Skeleton className="size-[60px] rounded-full" />
            <Skeleton className="h-3 w-12 rounded-full" />
          </div>
        ))}
      </div>
      <div className="grid grid-flow-dense grid-cols-3 gap-1 sm:gap-2">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className={i === 4 ? "row-span-2" : "aspect-square"}>
            <Skeleton className="size-full rounded-[6px] sm:rounded-[12px]" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** The search box (h1 from md, then the 48px field). */
export function SearchFieldSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="hidden h-11 items-center md:flex">
        <Skeleton className="h-8 w-36 rounded-full" />
      </div>
      <Skeleton className="h-12 w-full rounded-full md:mt-5" />
    </div>
  )
}

export function SearchSkeleton() {
  return (
    <>
      <MobileBarSkeleton />
      <PageWithRail rail={<RailSkeleton />}>
        <SearchFieldSkeleton />
        <DiscoverSkeleton />
      </PageWithRail>
    </>
  )
}

// ── Hashtag & place ────────────────────────────────────────────────

/** The hashtag header card (icon tile, #tag, count line, share button). */
export function TagHeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <Skeleton className="size-[100px] shrink-0 rounded-[24px] sm:size-[120px]" />
      <div className="min-w-0 flex-1">
        <div className="flex h-11 items-center">
          <Skeleton className="h-8 w-48 rounded-full" />
        </div>
        <div className="mt-1 flex h-5 items-center">
          <Skeleton className="h-3 w-20 rounded-full" />
        </div>
        <Skeleton className="mt-3 h-10 w-28 rounded-full" />
      </div>
    </div>
  )
}

export function TagBodySkeleton() {
  return (
    <>
      <TagHeaderSkeleton />
      <TabsSkeleton count={2} />
      <GridSkeleton />
    </>
  )
}

export function TagSkeleton() {
  return (
    <>
      <MobileBarSkeleton />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <TagBodySkeleton />
      </main>
    </>
  )
}

/** The place header card (coloured title block + Directions / Share). */
export function PlaceHeaderSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-4 overflow-hidden rounded-[28px] border border-line bg-surface"
    >
      <div className="px-5 pt-14 pb-5 sm:px-6">
        <Skeleton className="h-[18px] w-28 rounded-full" />
        <Skeleton className="mt-1 h-14 w-72 max-w-full rounded-[16px]" />
      </div>
      <div className="flex flex-wrap gap-2 px-5 pb-5 sm:px-6">
        <Skeleton className="h-10 w-32 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
    </div>
  )
}

export function PlaceBodySkeleton() {
  return (
    <>
      <PlaceHeaderSkeleton />
      <TabsSkeleton count={2} />
      <GridSkeleton />
    </>
  )
}

export function PlaceSkeleton() {
  return (
    <>
      <MobileBarSkeleton />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <PlaceBodySkeleton />
      </main>
    </>
  )
}
