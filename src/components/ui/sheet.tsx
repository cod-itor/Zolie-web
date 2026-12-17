"use client"

/**
 * Side / bottom sheets (Radix Dialog). Same overlay, close button, radius and motion as <Dialog>:
 * right/left slide in full height; bottom sheets get the drag handle (drag down to close) and safe-area padding.
 */
import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/locale"

import { DragHandle, overlayClass } from "./dialog"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return <SheetPrimitive.Overlay data-slot="sheet-overlay" className={cn(overlayClass, className)} {...props} />
}

const sides = {
  right:
    "inset-y-0 right-0 h-full w-[min(380px,calc(100vw-2.5rem))] rounded-l-[28px] border-l data-open:slide-in-from-right data-closed:slide-out-to-right",
  left: "inset-y-0 left-0 h-full w-[min(380px,calc(100vw-2.5rem))] rounded-r-[28px] border-r data-open:slide-in-from-left data-closed:slide-out-to-left",
  bottom:
    "inset-x-0 bottom-0 mx-auto max-h-[85dvh] w-full max-w-[560px] rounded-t-[28px] border border-b-0 pb-[env(safe-area-inset-bottom)] data-open:slide-in-from-bottom data-closed:slide-out-to-bottom",
  top: "inset-x-0 top-0 rounded-b-[28px] border-b data-open:slide-in-from-top data-closed:slide-out-to-top",
} as const

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: keyof typeof sides
  showCloseButton?: boolean
}) {
  const { t } = useLocale()
  const frameRef = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={frameRef}
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 border-line bg-popover text-body-m text-popover-foreground shadow-lg outline-none",
          "duration-[320ms] ease-enter data-open:animate-in data-closed:animate-out data-closed:duration-200 data-closed:ease-exit",
          "motion-reduce:[--tw-enter-opacity:0] motion-reduce:[--tw-enter-translate-x:0] motion-reduce:[--tw-enter-translate-y:0] motion-reduce:[--tw-exit-opacity:0] motion-reduce:[--tw-exit-translate-x:0] motion-reduce:[--tw-exit-translate-y:0] motion-reduce:[animation-duration:150ms]!",
          sides[side],
          className,
        )}
        {...props}
      >
        {side === "bottom" && <DragHandle frameRef={frameRef} closeRef={closeRef} className="-mb-4 sm:flex" />}
        {children}
        <SheetPrimitive.Close
          ref={closeRef}
          data-slot="sheet-close"
          tabIndex={showCloseButton ? undefined : -1}
          className={cn(
            "absolute top-3.5 right-3.5 z-20 flex size-10 items-center justify-center rounded-full bg-current/8 opacity-80 transition-[opacity,background-color] duration-micro outline-none after:absolute after:-inset-0.5 after:content-[''] hover:bg-current/14 hover:opacity-100 focus-visible:shadow-focus [&_svg]:size-[18px]",
            !showCloseButton && "sr-only",
          )}
        >
          <XIcon />
          <span className="sr-only">{t({ en: "Close", km: "បិទ" })}</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-1 px-6 pt-6 pr-16", className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col-reverse gap-2 px-6 pb-6 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-title-l text-foreground", className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-body-s text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger }
