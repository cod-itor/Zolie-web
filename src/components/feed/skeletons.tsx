import { Skeleton } from "@/components/ui/skeleton"

/** Loading placeholder that matches the post card layout (Figma: Home · Loading). */
export function PostCardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading posts">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface pt-4 pb-4">
          <div className="flex items-center gap-3 px-4">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-32 rounded-full" />
              <Skeleton className="h-3 w-48 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col gap-2 px-4">
            <Skeleton className="h-3.5 w-full rounded-full" />
            <Skeleton className="h-3.5 w-2/3 rounded-full" />
          </div>
          <div className="px-3">
            <Skeleton className="aspect-[574/420] w-full rounded-lg" />
          </div>
          <div className="flex gap-3 px-4">
            <Skeleton className="h-8 w-16 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-full" />
            <Skeleton className="h-8 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
