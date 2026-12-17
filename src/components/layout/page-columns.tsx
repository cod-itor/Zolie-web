/**
 * Page layout inside the app shell (left nav is in the shell):
 *   centre column (max 640px) + right rail (stories / contacts / suggestions / trending / events).
 * The right rail is sticky and scrolls on its own; it shows from xl (1280px) up.
 * Pages that don't want the rail use <PageColumn> (centred, configurable width).
 */
import { cn } from "@/lib/utils"

import { PanelSkeleton } from "@/components/feed/side-panels"
import { Skeleton } from "@/components/ui/skeleton"

import { RightRail } from "./right-rail"

export function PageWithRail({
  children,
  rail,
  className,
}: {
  children: React.ReactNode
  /** Custom right-rail content; defaults to the shared discovery rail */
  rail?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1100px] justify-center gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-6",
        className,
      )}
    >
      <main className="flex w-full max-w-[640px] min-w-0 flex-1 flex-col">{children}</main>
      <aside
        aria-label="Discover"
        className="sticky top-6 scrollbar-none hidden max-h-[calc(100dvh-3rem)] w-[340px] shrink-0 flex-col gap-6 overflow-y-auto overscroll-contain pb-6 xl:flex"
      >
        {rail ?? <RightRail />}
      </aside>
    </div>
  )
}

export function PageColumn({
  children,
  className,
  width = "max-w-[834px]",
}: {
  children: React.ReactNode
  className?: string
  width?: string
}) {
  return <main className={cn("mx-auto w-full px-4 pt-2 pb-12 md:px-6 md:pt-6", width, className)}>{children}</main>
}

/**
 * Loading shape of the signed-in right rail (search, stories, contacts, trending), for page skeletons:
 * `<PageWithRail rail={<RailSkeleton />}>`. Uses no session or data, so the app gate can render it
 * while the session is still being restored.
 */
export function RailSkeleton() {
  return (
    <>
      <div className="pr-14" aria-hidden="true">
        <Skeleton className="h-11 rounded-full" />
      </div>
      <PanelSkeleton rows={1} round />
      <PanelSkeleton rows={4} round />
      <PanelSkeleton rows={4} />
    </>
  )
}
