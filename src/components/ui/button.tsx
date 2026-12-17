import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

/**
 * shadcn Button, restyled to the Zolie "Button" component in Figma:
 * pill shape, Small 32 / Medium 40 / Large 48, Label S/M/L text.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-[color,background-color,box-shadow,transform] outline-none select-none focus-visible:shadow-focus active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-brand-hover active:bg-brand-pressed",
        secondary: "bg-brand-soft text-on-soft hover:bg-brand-soft-hover",
        outline: "border-line-default bg-surface text-foreground hover:bg-subtle aria-expanded:bg-subtle",
        ghost: "text-foreground hover:bg-subtle aria-expanded:bg-subtle",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        "destructive-soft": "bg-danger-soft text-danger hover:bg-danger-soft/70",
        glass: "border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20",
        white: "bg-white text-ink shadow-[0_12px_32px_-8px_rgb(13_6_32/0.25)] hover:bg-white/90",
        link: "rounded-md text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3.5 text-label-s [&_svg:not([class*='size-'])]:size-4",
        default: "h-10 px-[18px] text-label-m",
        lg: "h-12 px-6 text-label-l [&_svg:not([class*='size-'])]:size-5",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-4",
        icon: "size-10 [&_svg:not([class*='size-'])]:size-5",
        "icon-lg": "size-12 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
