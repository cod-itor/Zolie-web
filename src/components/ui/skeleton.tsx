import { cn } from "@/lib/utils"

/** Placeholder block with a soft shimmer (static under prefers-reduced-motion). Match the final layout's size. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("shimmer rounded-md bg-[#E9E3F5] dark:bg-white/[0.07]", className)}
      {...props}
    />
  )
}

export { Skeleton }
