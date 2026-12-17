/**
 * Full-page skeletons for area D: what each page shows with nothing cached, INCLUDING the page wrapper,
 * so the swap to real content has no layout shift. Only Skeleton/layout primitives: no SWR, no session,
 * no params — the app gate can render them during a hard reload.
 *
 *   ProfileSkeleton          /u/[username] (+ /clips, /saved, /collections)  header + tab bar + grid
 *   ProfileHeaderSkeleton    just the header part (cover, avatar, name, counts, actions, tab bar)
 *   FollowersSkeleton        /u/[username]/followers
 *   CollectionSkeleton       /u/[username]/collections/[id]
 *   SettingsSkeleton         /settings (variant "index") and any /settings/* page (variant "page")
 *   InsightsSkeleton         /insights
 *
 * Wrapper classes mirror the real pages exactly — keep them in sync when a page layout changes.
 */
import { ArrowLeft } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/** Same box as <MobileHeader> (phones only): back arrow + title bar. */
function MobileHeaderSkeleton({ back = true, actions = 0 }: { back?: boolean; actions?: number }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "sticky top-0 z-30 flex h-[60px] items-center gap-1 bg-background/90 px-2 backdrop-blur-md md:hidden",
        !back && "px-4",
      )}
    >
      {back && (
        <span className="flex size-11 items-center justify-center text-faint">
          <ArrowLeft className="size-6" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <Skeleton className="h-6 w-40 rounded-full" />
      </span>
      {Array.from({ length: actions }, (_, i) => (
        <Skeleton key={i} className="mx-1.5 size-8 rounded-full" />
      ))}
    </div>
  )
}

function Rows({ n, avatar = 44, className }: { n: number; avatar?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col", className)}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-2.5">
          <Skeleton className="shrink-0 rounded-full" style={{ width: avatar, height: avatar }} />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-1/2 rounded-full" />
            <Skeleton className="h-3 w-1/3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** n people rows (avatar 44 + two lines, py-2.5) — same box as the real rows. */
export function PeopleRowsSkeleton({ n = 8, className }: { n?: number; className?: string }) {
  return <Rows n={n} className={className} />
}

/** One row of the people lists (followers, requests, blocks) — also the ListFooter load-more placeholder. */
export function PersonRowSkeleton() {
  return <Rows n={1} />
}

// ── Profile ───────────────────────────────────────────────────────

/** Square (posts) or 9:16 (clips) tiles — same grid as the real tabs. */
export function TileGridSkeleton({ count = 9, tall }: { count?: number; tall?: boolean }) {
  return (
    <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton className={cn("w-full rounded-none md:rounded-[16px]", tall ? "aspect-[9/16]" : "aspect-square")} />
        </li>
      ))}
    </ul>
  )
}

/** One grid row of tiles — the ListFooter load-more placeholder for grids. */
export function TileRowSkeleton({ tall }: { tall?: boolean }) {
  return <TileGridSkeleton count={3} tall={tall} />
}

/** Header part of the profile (inside the profile <main>): cover, avatar, names, meta, counts, actions, tab bar. */
export function ProfileHeaderSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[3/1] w-full rounded-[24px] md:aspect-[834/240] md:rounded-[28px]" />
      <div className="relative px-1 md:px-6">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div className="-mt-14 md:-mt-16">
            <span className="block size-24 rounded-full border-[3px] border-surface bg-background md:size-32 md:border-4 md:border-background">
              <Skeleton className="size-full rounded-full" />
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 pb-1 max-md:basis-full max-md:pb-0">
            <Skeleton className="h-8 w-48 max-w-full rounded-full md:h-11 md:w-64" />
          </div>
          <div className="hidden items-center gap-2 pb-2 md:flex">
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </div>
        {/* @username · city · joined */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-4 w-36 rounded-full" />
        </div>
        {/* (bio is optional → not reserved; it can only push content down below the fold) */}
        {/* counts */}
        <div className="mt-3 flex gap-6">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        {/* phone actions */}
        <div className="mt-4 flex gap-2 md:hidden">
          <Skeleton className="h-10 flex-1 rounded-full" />
          <Skeleton className="h-10 flex-1 rounded-full" />
          <Skeleton className="size-10 rounded-full" />
        </div>
      </div>
      {/* tab bar */}
      <div className="mt-6 flex h-11 items-center gap-1 border-b border-line">
        {[56, 48, 56, 88].map((w, i) => (
          <span key={i} className="px-3">
            <Skeleton className="h-4 rounded-full" style={{ width: w }} />
          </span>
        ))}
      </div>
    </div>
  )
}

/** /u/[username] with nothing cached: phone header + profile <main> with header + grid. */
export function ProfileSkeleton({ tall }: { tall?: boolean } = {}) {
  return (
    <>
      <MobileHeaderSkeleton actions={1} />
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-6" aria-busy="true">
        <ProfileHeaderSkeleton />
        <TileGridSkeleton count={tall ? 6 : 9} tall={tall} />
      </main>
    </>
  )
}

// ── Followers ─────────────────────────────────────────────────────

/** The followers card body (tabs + search + rows), used inside the page and by FollowersSkeleton. */
export function FollowersCardSkeleton() {
  return (
    <section className="rounded-[28px] border border-line bg-surface p-5" aria-busy="true">
      <Skeleton className="mb-4 hidden h-7 w-40 rounded-full md:block" />
      <div className="grid h-11 grid-cols-2 items-center border-b border-line">
        <Skeleton className="mx-auto h-4 w-24 rounded-full" />
        <Skeleton className="mx-auto h-4 w-24 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-11 w-full rounded-full" />
      <Rows n={8} className="mt-3" />
    </section>
  )
}

export function FollowersSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <main className="mx-auto max-w-[520px] px-4 pt-2 pb-12 md:pt-10">
        <FollowersCardSkeleton />
      </main>
    </>
  )
}

// ── Collection ────────────────────────────────────────────────────

/** Title block of /collections/[id] (name + caption + menu). */
export function CollectionHeaderSkeleton() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <Skeleton className="size-10 rounded-full max-md:hidden" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-8 w-48 rounded-full" />
        <Skeleton className="h-4 w-56 rounded-full" />
      </div>
      <Skeleton className="size-10 rounded-full" />
    </div>
  )
}

export function CollectionSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-8" aria-busy="true">
        <CollectionHeaderSkeleton />
        <TileGridSkeleton count={6} />
      </main>
    </>
  )
}

// ── Settings ──────────────────────────────────────────────────────

/** A settings card with `rows` toggle/link rows (row = 40px icon + text, py-2.5). */
export function SettingsCardSkeleton({ rows = 3, title = true }: { rows?: number; title?: boolean }) {
  return (
    <div className="rounded-[24px] border border-line bg-surface p-5" aria-hidden="true">
      {title && <Skeleton className="h-5 w-40 rounded-full" />}
      <div className={cn("flex flex-col", title && "mt-3")}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 py-2.5">
            <Skeleton className="size-10 shrink-0 rounded-[12px]" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/2 rounded-full" />
              <Skeleton className="h-3 w-2/3 rounded-full" />
            </div>
            <Skeleton className="h-6 w-10 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Generic settings sub-page (title row + two cards) — the <main> of a /settings/* page. */
export function SettingsPageSkeleton() {
  return (
    <main className="min-w-0 flex-1" aria-busy="true">
      <div className="mb-4 flex h-10 items-center gap-2">
        <Skeleton className="size-10 rounded-full md:hidden" />
        <Skeleton className="h-8 w-48 rounded-full" />
      </div>
      <div className="flex flex-col gap-4">
        <SettingsCardSkeleton rows={3} />
        <SettingsCardSkeleton rows={4} />
      </div>
    </main>
  )
}

function SettingsNavSkeleton({ index }: { index: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "w-full shrink-0 md:sticky md:top-7 md:block md:w-[220px] md:self-start md:rounded-[24px] md:border md:border-line md:bg-surface md:p-2.5",
        index ? "block" : "hidden",
      )}
    >
      <Skeleton className="mx-2.5 mt-2 mb-3 hidden h-7 w-28 rounded-full md:block" />
      <div className="mb-4 flex items-center gap-2 md:hidden">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-8 w-32 rounded-full" />
      </div>
      <Skeleton className="mb-4 h-[74px] rounded-[20px] md:hidden" />
      <div className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-1.5 md:border-0 md:bg-transparent md:p-0">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex min-h-12 items-center gap-3 px-3 py-1.5 md:min-h-10">
            <Skeleton className="size-[18px] rounded-[6px]" />
            <Skeleton className="h-4 w-32 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Whole settings page incl. the settings layout wrapper.
 * "index" = /settings (phones: the nav list; desktop: nav + Account), "page" = any /settings/* page.
 */
export function SettingsSkeleton({ variant = "page" }: { variant?: "index" | "page" }) {
  const index = variant === "index"
  return (
    <div
      className="mx-auto flex max-w-[1000px] flex-col gap-6 px-4 pt-4 pb-16 md:flex-row md:gap-6 md:px-6 md:pt-7 xl:gap-8"
      aria-busy="true"
    >
      <SettingsNavSkeleton index={index} />
      {index ? (
        <div className="hidden min-w-0 flex-1 md:block">
          <SettingsPageSkeleton />
        </div>
      ) : (
        <SettingsPageSkeleton />
      )}
    </div>
  )
}

// ── Insights ──────────────────────────────────────────────────────

/** Stat cards + chart + bottom cards at their real heights (the part under the range tabs). */
export function InsightsBodySkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[114px] rounded-[24px] lg:h-[154px]" />
        ))}
      </div>
      <Skeleton className="h-[296px] rounded-[24px] md:h-[328px]" />
      <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
        <Skeleton className="h-[260px] rounded-[24px]" />
        <Skeleton className="h-[200px] rounded-[24px] lg:h-[260px]" />
      </div>
    </div>
  )
}

/** Range tab row (4 pills) as rendered above the insights body. */
export function InsightsRangeSkeleton() {
  return (
    <div className="flex md:-mt-16 md:justify-end" aria-hidden="true">
      <Skeleton className="h-11 w-[300px] max-w-full rounded-full" />
    </div>
  )
}

export function InsightsSkeleton() {
  return (
    <>
      <MobileHeaderSkeleton />
      <div className="mx-auto hidden max-w-[1000px] px-8 pt-7 md:block" aria-hidden="true">
        <Skeleton className="h-10 w-40 rounded-full" />
        <Skeleton className="mt-2 h-5 w-72 rounded-full" />
      </div>
      <main className="relative mx-auto max-w-[1000px] px-4 pt-2 pb-12 md:px-8 md:pt-6">
        <div className="relative flex flex-col gap-4">
          <InsightsRangeSkeleton />
          <InsightsBodySkeleton />
        </div>
      </main>
    </>
  )
}
