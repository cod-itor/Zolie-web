"use client"

/**
 * Small building blocks every data screen uses, so loading / error / paging look the same everywhere.
 *
 *   if (error && !data) return <InlineError error={error} onRetry={() => mutate()} />
 *   …items…
 *   <ListFooter list={list} />          // infinite-scroll sentinel + spinner + calm "end" line
 */
import { useEffect, useState } from "react"
import { Loader2, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useLoadMoreRef, type CursorList } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"

/** Calm inline error with a retry button (never a blank page). */
export function InlineError({
  error,
  onRetry,
  className,
  compact,
}: {
  error: unknown
  onRetry?: () => void
  className?: string
  compact?: boolean
}) {
  const { locale, t } = useLocale()
  const offline = hasCode(error, "NETWORK_ERROR")
  return (
    <div
      role="alert"
      className={cn(
        "flex animate-fade-in flex-col items-center gap-3 rounded-[20px] border border-line bg-surface text-center",
        compact ? "px-4 py-4" : "px-6 py-10",
        className,
      )}
    >
      <p className="text-title-m text-foreground">
        {offline ? t({ en: "You’re offline", km: "គ្មានអ៊ីនធឺណិត" }) : t({ en: "Couldn’t load this", km: "មិនអាចផ្ទុកបានទេ" })}
      </p>
      <p lang={locale} className="max-w-sm text-body-s text-muted-foreground">
        {errorMessage(error, locale)}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="press">
          <RefreshCw /> {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
        </Button>
      )}
    </div>
  )
}

/** Bottom of an infinite list: loads the next page ~1200px before the end. */
export function ListFooter({
  list,
  endLabel,
  className,
  skeleton,
}: {
  list: Pick<CursorList<unknown>, "items" | "error" | "hasMore" | "isLoadingMore" | "loadMore" | "refresh">
  /** Shown once there's nothing more (omit for no line) */
  endLabel?: string
  className?: string
  /** Row-shaped placeholder shown while there's more to load (instead of the spinner), so the next page
   *  slides into space that's already there */
  skeleton?: React.ReactNode
}) {
  const ref = useLoadMoreRef(list)
  const { t } = useLocale()
  if (list.error && list.items.length > 0) {
    return <InlineError compact error={list.error} onRetry={() => void list.refresh()} className={className} />
  }
  if (skeleton && (list.hasMore || list.isLoadingMore)) {
    return (
      // content-visibility: auto → while this placeholder is off-screen (the person is reading the top of the
      // list) the browser skips rendering it, so its shimmer animations don't run on every frame. The box
      // keeps its last size, so the load-more observer (1200px early) still fires on time.
      <div
        ref={ref}
        className={cn("[contain-intrinsic-size:auto_320px] [content-visibility:auto]", className)}
        aria-busy="true"
        aria-label={t({ en: "Loading more", km: "កំពុងផ្ទុក" })}
      >
        {skeleton}
      </div>
    )
  }
  // Nothing more to load and no end line: no box at all (no empty gap under a finished list)
  if (!list.hasMore && !list.isLoadingMore && !(endLabel && list.items.length > 0)) {
    return <div ref={ref} aria-hidden="true" />
  }
  return (
    <div ref={ref} className={cn("flex min-h-12 items-center justify-center py-4", className)}>
      {list.hasMore || list.isLoadingMore ? (
        <Loader2 className="size-5 animate-spin text-faint" aria-label={t({ en: "Loading more", km: "កំពុងផ្ទុក" })} />
      ) : (
        <p className="text-body-s text-faint">{endLabel}</p>
      )}
    </div>
  )
}

/**
 * true until shortly after the first data has painted — use it to stagger only the first load
 * (later pages, revalidations and live pushes appear without the cascade).
 */
export function useFirstLoad(ready: boolean) {
  // Data already cached when the screen mounts (returning to a tab, going back) → no stagger at all:
  // the list should simply be there. Only a real first load (data arrives after mount) staggers in.
  const [first, setFirst] = useState(() => !ready)
  useEffect(() => {
    if (!ready || !first) return
    const id = setTimeout(() => setFirst(false), 700)
    return () => clearTimeout(id)
  }, [ready, first])
  return first
}

/** Stagger index for first-load enter animations: only items of the first page animate. */
export function staggerStyle(index: number, firstLoad: boolean): React.CSSProperties | undefined {
  return firstLoad ? ({ "--i": index } as React.CSSProperties) : undefined
}
