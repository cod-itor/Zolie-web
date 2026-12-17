import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-md border border-line-default bg-surface px-4 text-body-l text-foreground transition-[border-color,box-shadow] outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-faint hover:border-line-strong/60 focus-visible:border-ring focus-visible:shadow-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:focus-visible:shadow-[0_0_0_4px_rgb(220_38_38/0.2)]",
        className,
      )}
      {...props}
    />
  )
}

export { Input }
