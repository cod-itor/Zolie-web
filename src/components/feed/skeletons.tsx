import { Skeleton } from "@/components/ui/skeleton"

/**
 * Placeholder with the post card's exact box model (border, paddings, gaps, avatar, caption lines,
 * square media capped like real media, reaction row, divider, action row), so the swap doesn't shift.
 */
export function PostCardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading posts">
      {Array.from({ length: count }, (_, i) => (
        <PostCardSkeletonItem key={i} />
      ))}
    </div>
  )
}

export function PostCardSkeletonItem() {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface pt-4 pb-2" aria-hidden="true">
      <div className="flex h-10 items-center gap-3 pr-3 pl-4">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-32 rounded-full" />
          <Skeleton className="h-3 w-44 rounded-full" />
        </div>
        <Skeleton className="size-7 rounded-full sm:w-20" />
        <Skeleton className="size-9 rounded-full" />
      </div>
      <div className="flex flex-col px-4">
        <div className="flex h-[26px] items-center">
          <Skeleton className="h-3.5 w-full rounded-full" />
        </div>
        <div className="flex h-[26px] items-center">
          <Skeleton className="h-3.5 w-2/3 rounded-full" />
        </div>
      </div>
      <div className="px-3">
        <Skeleton className="aspect-square max-h-[min(560px,75vh)] w-full rounded-lg" />
      </div>
      <div className="flex h-6 items-center gap-2 px-4">
        <Skeleton className="h-3 w-24 rounded-full" />
        <div className="flex-1" />
        <Skeleton className="h-3 w-28 rounded-full" />
      </div>
      <div className="px-4">
        <div className="h-px bg-line" />
      </div>
      <div className="flex h-10 items-center gap-1 px-2">
        <Skeleton className="h-8 w-14 rounded-full" />
        <Skeleton className="h-8 w-14 rounded-full" />
        <Skeleton className="h-8 w-14 rounded-full" />
        <div className="flex-1" />
        <Skeleton className="size-9 rounded-full" />
      </div>
    </div>
  )
}
