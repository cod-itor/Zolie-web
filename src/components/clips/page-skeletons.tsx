/**
 * First-load skeletons for area B (Clips, sounds, stories). Layout primitives only — no SWR, session
 * or params — so the app gate can render them during session restore and the views can render the
 * same pieces while loading: the swap to real content has no layout shift.
 *
 *   ClipsSkeleton        /clips (full-bleed player on phones, column + side panel on md / lg)
 *   SoundSkeleton        /sounds/[id]
 *   StoriesStripSkeleton story rings (home strip; A uses it inside HomeSkeleton)
 *   StoryViewerSkeleton  /stories/[username]
 *   UploadClipSkeleton   /clips/upload · CreateStorySkeleton /stories/create
 */
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// ── Clips ──────────────────────────────────────────────────────────

/** Shared with ClipsFeed: the <main> wrapper (keeps room for the fixed bell at md+). */
export const CLIPS_MAIN =
  "md:mx-auto md:flex md:max-w-[1176px] md:gap-10 md:px-6 md:pt-5 md:pr-16 md:pb-6 xl:px-10 xl:pr-16"
export const CLIPS_COLUMN = "md:flex md:flex-1 md:flex-col md:items-center lg:flex-none xl:ml-20"
export const CLIPS_PLAYER =
  "fixed inset-0 z-0 overflow-hidden bg-black md:relative md:inset-auto md:z-auto md:aspect-[9/16] md:h-[min(836px,calc(100dvh-108px))] md:rounded-[28px] md:shadow-lg"
export const CLIPS_ASIDE = "hidden w-[360px] shrink-0 flex-col gap-5 lg:flex"

/** One clip frame: dark shimmer, action column on the right, caption lines bottom-left. */
export function ClipSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative h-dvh overflow-hidden bg-ink md:h-full", className)} aria-busy="true">
      <div className="shimmer absolute inset-0 opacity-30" />
      <div className="absolute right-3 bottom-[112px] flex flex-col items-center gap-1 rounded-full border border-white/10 bg-black/25 px-1.5 py-3 md:bottom-5">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className="flex w-14 flex-col items-center gap-0.5 py-1">
            <Skeleton className="size-6 rounded-full bg-white/15 dark:bg-white/15" />
            <Skeleton className="h-3 w-6 rounded-full bg-white/15 dark:bg-white/15" />
          </span>
        ))}
        <Skeleton className="my-1.5 h-6 w-6 rounded-full bg-white/15 dark:bg-white/15" />
      </div>
      <div className="absolute right-20 bottom-[112px] left-4 flex flex-col gap-2 md:bottom-5">
        <div className="flex items-center gap-2">
          <Skeleton className="size-8 rounded-full bg-white/15 dark:bg-white/15" />
          <Skeleton className="h-4 w-28 rounded-full bg-white/15 dark:bg-white/15" />
        </div>
        <Skeleton className="h-3.5 w-full rounded-full bg-white/15 dark:bg-white/15" />
        <Skeleton className="h-3.5 w-2/3 rounded-full bg-white/15 dark:bg-white/15" />
        <Skeleton className="h-6 w-40 rounded-full bg-white/15 dark:bg-white/15" />
      </div>
    </div>
  )
}

/** Desktop side panel of /clips: author card, sound card, comments card. */
export function ClipAsideSkeleton() {
  return (
    <>
      <div className="rounded-[24px] border border-line bg-surface p-5" aria-busy="true">
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-3.5 w-full rounded-full" />
        <Skeleton className="mt-2 h-3.5 w-3/4 rounded-full" />
        <Skeleton className="mt-4 h-3 w-16 rounded-full" />
      </div>
      <div className="flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
        <Skeleton className="size-12 rounded-[14px]" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-40 rounded-full" />
          <Skeleton className="h-3 w-24 rounded-full" />
        </div>
      </div>
      <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-4">
        <Skeleton className="h-5 w-28 rounded-full" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <Skeleton className="h-12 flex-1 rounded-[16px]" />
          </div>
        ))}
        <Skeleton className="mt-2 h-11 w-full rounded-full" />
      </div>
    </>
  )
}

/** /clips with nothing cached. */
export function ClipsSkeleton() {
  return (
    <main className={CLIPS_MAIN} aria-busy="true">
      <div className={CLIPS_COLUMN}>
        <div className="mb-4 hidden h-9 w-full items-center gap-2 md:flex">
          <Skeleton className="h-9 w-[190px] rounded-full" />
          <Skeleton className="ml-auto h-8 w-[104px] rounded-full" />
        </div>
        <div className="flex items-center gap-5">
          <div className={CLIPS_PLAYER}>
            <ClipSkeleton />
          </div>
          <div className="hidden flex-col gap-3 md:flex">
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="size-12 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-3 hidden h-3 w-48 self-start rounded-full md:block" />
      </div>
      <aside className={CLIPS_ASIDE}>
        <ClipAsideSkeleton />
      </aside>
      {/* phone tabs over the player */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-center gap-5 pt-[max(14px,env(safe-area-inset-top))] md:hidden">
        <Skeleton className="h-6 w-16 rounded-full bg-white/15 dark:bg-white/15" />
        <Skeleton className="h-6 w-20 rounded-full bg-white/15 dark:bg-white/15" />
      </div>
    </main>
  )
}

/** /clips/upload before the form is ready (phone header + card with the drop zone). */
export function UploadClipSkeleton() {
  return (
    <>
      <div className="flex h-[60px] items-center gap-2 px-2 md:hidden">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-6 w-28 rounded-full" />
      </div>
      <main className="mx-auto max-w-[760px] px-4 pb-10 md:px-6 md:pt-10" aria-busy="true">
        <div className="rounded-[32px] md:border md:border-line md:bg-surface md:p-8 md:shadow-md">
          <Skeleton className="mb-6 hidden h-8 w-40 rounded-full md:block" />
          <UploadFormSkeleton />
        </div>
      </main>
    </>
  )
}

/** The upload form body (steps + drop zone + footer). */
export function UploadFormSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <div className="flex items-center gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-1 items-center gap-2 last:flex-none">
            <Skeleton className="size-7 rounded-full" />
            <Skeleton className="h-3.5 w-14 rounded-full" />
            {i < 2 && <Skeleton className="h-0.5 flex-1 rounded-full" />}
          </div>
        ))}
      </div>
      <Skeleton className="h-[330px] rounded-[24px]" />
      <div className="flex items-center gap-3 border-t border-line pt-4">
        <Skeleton className="h-6 w-36 rounded-full" />
        <Skeleton className="ml-auto h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
    </div>
  )
}

// ── Sound ──────────────────────────────────────────────────────────

/** /sounds/[id] with nothing cached: phone header, sound card, heading, 9:16 grid. */
export function SoundSkeleton() {
  return (
    <>
      <div className="flex h-[60px] items-center gap-2 px-2 md:hidden">
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7" aria-busy="true">
        <SoundBodySkeleton />
      </main>
    </>
  )
}

export function SoundBodySkeleton() {
  return (
    <>
      <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <Skeleton className="size-[124px] shrink-0 rounded-[24px] sm:size-[160px]" />
        <div className="flex min-w-0 flex-col">
          <Skeleton className="h-3.5 w-16 rounded-full" />
          <Skeleton className="mt-2 h-9 w-56 rounded-full" />
          <Skeleton className="mt-2 h-4 w-44 rounded-full" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-10 w-36 rounded-full" />
            <Skeleton className="size-10 rounded-full" />
          </div>
        </div>
      </section>
      <Skeleton className="mt-8 h-[26px] w-52 rounded-full" />
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i}>
            <Skeleton className="aspect-[9/16] w-full rounded-[18px]" />
          </li>
        ))}
      </ul>
    </>
  )
}

// ── Stories ────────────────────────────────────────────────────────

/** One ring slot: 68 px circle + caption line, 76 px wide (same as the real bubble). */
export function StoryRingSkeleton() {
  return (
    <div className="flex w-[76px] flex-col items-center gap-1.5" aria-hidden="true">
      <Skeleton className="size-[68px] rounded-full" />
      <span className="flex h-4 items-center">
        <Skeleton className="h-3 w-12 rounded-full" />
      </span>
    </div>
  )
}

/** The rings strip with nothing cached ("Your story" + 6 rings). */
export function StoriesStripSkeleton({ className, count = 7 }: { className?: string; count?: number }) {
  return (
    // Hidden from the first paint when the boot script knows this device's strip is empty (<html data-rings="0">)
    <div
      className={cn("-mx-4 scrollbar-none overflow-x-hidden px-4 [html[data-rings='0']_&]:hidden", className)}
      aria-busy="true"
    >
      <ul className="flex gap-2 py-1">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <StoryRingSkeleton />
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Inside the 9:16 story frame: progress bars, header, reply bar. */
export function StoryFrameSkeleton() {
  return (
    <div className="absolute inset-0 bg-ink-raised" aria-busy="true">
      <div className="shimmer absolute inset-0 opacity-25" />
      <div className="absolute inset-x-3 top-3 flex gap-1">
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className="h-[3px] flex-1 rounded-full bg-white/25" />
        ))}
      </div>
      <div className="absolute inset-x-3 top-7 flex items-center gap-2.5">
        <Skeleton className="size-9 rounded-full bg-white/15 dark:bg-white/15" />
        <Skeleton className="h-3.5 w-28 rounded-full bg-white/15 dark:bg-white/15" />
      </div>
      <Skeleton className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] h-11 rounded-full bg-white/10 dark:bg-white/10" />
    </div>
  )
}

/** /stories/[username] with nothing cached (full screen, dark). */
export function StoryViewerSkeleton() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink" aria-busy="true">
      <div className="absolute top-6 left-8 hidden items-center gap-2.5 md:flex">
        <Skeleton className="size-9 rounded-[10px] bg-white/10 dark:bg-white/10" />
        <Skeleton className="h-7 w-20 rounded-full bg-white/10 dark:bg-white/10" />
      </div>
      <section className="relative h-dvh w-screen overflow-hidden bg-black md:aspect-[9/16] md:h-[min(800px,calc(100dvh-80px))] md:w-auto md:rounded-[28px]">
        <StoryFrameSkeleton />
      </section>
    </div>
  )
}

/** /stories/create with nothing cached: ink stage, 9:16 frame + controls panel (same as the creator). */
export function CreateStorySkeleton() {
  const dim = "bg-white/10 dark:bg-white/10"
  return (
    <main className="dark min-h-dvh bg-ink" aria-busy="true">
      <div className="absolute top-6 left-8 hidden items-center gap-2.5 md:flex">
        <Skeleton className={cn("size-9 rounded-[10px]", dim)} />
        <Skeleton className={cn("h-7 w-20 rounded-full", dim)} />
      </div>
      <div className="flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 md:hidden">
        <Skeleton className={cn("h-6 w-28 rounded-full", dim)} />
        <Skeleton className={cn("size-11 rounded-full", dim)} />
      </div>
      <div className="mx-auto flex flex-col items-center gap-6 px-4 pb-10 md:flex-row md:items-start md:justify-center md:gap-10 md:px-8 md:pt-[72px]">
        <Skeleton
          className={cn(
            "aspect-[9/16] w-[min(100%,300px)] shrink-0 rounded-[22px] md:h-[min(760px,calc(100dvh-112px))] md:w-auto md:rounded-[28px]",
            dim,
          )}
        />
        <div className="flex w-full max-w-[440px] flex-col gap-5 md:rounded-[28px] md:bg-ink-raised md:p-6">
          <Skeleton className={cn("hidden h-6 w-28 rounded-full md:block", dim)} />
          <Skeleton className={cn("h-9 w-64 rounded-full", dim)} />
          <Skeleton className={cn("h-10 w-52 rounded-full", dim)} />
          <div className="flex gap-2">
            <Skeleton className={cn("h-10 w-28 rounded-full", dim)} />
            <Skeleton className={cn("h-10 w-32 rounded-full", dim)} />
            <Skeleton className={cn("h-10 w-32 rounded-full", dim)} />
          </div>
          <Skeleton className={cn("h-[68px] rounded-[18px]", dim)} />
          <Skeleton className={cn("h-[68px] rounded-[18px]", dim)} />
          <Skeleton className={cn("ml-auto h-12 w-44 rounded-full", dim)} />
        </div>
      </div>
    </main>
  )
}
