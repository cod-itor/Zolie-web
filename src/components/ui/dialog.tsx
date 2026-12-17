"use client"

/**
 * Zolie dialog system — one look for every modal.
 *
 *   <Dialog open onOpenChange>
 *     <DialogContent size="sm | md | lg">          sm 400 · md 520 (default) · lg 720
 *       <DialogHeader>                              sticky; title + optional description, room for the ✕
 *         <DialogTitle /> <DialogDescription />
 *       </DialogHeader>
 *       …body…                                      scrolls inside the dialog (no page scroll, no double bars)
 *       <DialogFooter>…</DialogFooter>              sticky; primary action last = right on desktop, top on phones
 *     </DialogContent>
 *   </Dialog>
 *
 * Phones (< 640px): a bottom sheet — slides up, drag handle (drag down to close), safe-area padding,
 * lifts above the on-screen keyboard. ≥ 640px: centred card, fade + scale from 0.96.
 * Reduced motion: a plain 150ms fade. `className` styles the scrolling body; `frameClassName` the card.
 */
import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useLocale } from "@/lib/i18n/locale"

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

/** Dim + light blur (blur only ≥ 640px: a full-screen backdrop-filter is the main source of jank on phones). */
const overlayClass =
  "fixed inset-0 isolate z-50 bg-[#170b2e]/50 duration-200 sm:bg-[#170b2e]/40 sm:supports-backdrop-filter:backdrop-blur-[3px] dark:bg-black/65 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:duration-150 motion-reduce:[animation-duration:150ms]!"

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn(overlayClass, className)} {...props} />
}

const sizes = {
  sm: "sm:max-w-[400px]",
  md: "sm:max-w-[520px]",
  lg: "sm:max-w-[720px]",
} as const

/** Shared frame: bottom sheet on phones, centred card from 640px. */
const frameClass = cn(
  "fixed z-50 flex flex-col overflow-hidden border border-line bg-popover text-body-m text-popover-foreground shadow-lg outline-none [--dp:1.25rem] sm:[--dp:1.5rem]",
  // phone: bottom sheet that sits above the keyboard (--kb is set from visualViewport)
  "inset-x-0 bottom-[var(--kb,0px)] max-h-[calc(100dvh-var(--kb,0px)-env(safe-area-inset-top)-0.75rem)] rounded-t-[28px] border-b-0",
  "duration-[320ms] ease-enter data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:duration-200 data-closed:ease-exit data-closed:slide-out-to-bottom",
  // ≥ 640px: centred card, fade + scale from 0.96
  "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[min(calc(100dvh-4rem),780px)] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px] sm:border-b",
  "sm:duration-[220ms] sm:data-open:fade-in-0 sm:data-open:[--tw-enter-translate-y:0] sm:data-open:zoom-in-96 sm:data-closed:duration-150 sm:data-closed:fade-out-0 sm:data-closed:[--tw-exit-translate-y:0] sm:data-closed:zoom-out-96",
  // reduced motion: plain fade
  "motion-reduce:[--tw-enter-opacity:0] motion-reduce:[--tw-enter-scale:1] motion-reduce:[--tw-enter-translate-y:0] motion-reduce:[--tw-exit-opacity:0] motion-reduce:[--tw-exit-scale:1] motion-reduce:[--tw-exit-translate-y:0] motion-reduce:[animation-duration:150ms]!",
)

/** Body: scrolls inside the frame; header/footer stick to its edges. */
const bodyClass =
  "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-(--dp) pt-2 pb-[max(var(--dp),env(safe-area-inset-bottom))] sm:pt-(--dp) sm:pb-(--dp) has-[[data-slot=dialog-header]]:pt-0 has-[[data-slot=dialog-footer]]:pb-0"

/** Lifts a phone sheet above the on-screen keyboard (iOS + Android), via the --kb custom property. */
function useKeyboardInset(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const el = ref.current
    const vv = typeof window !== "undefined" ? window.visualViewport : null
    if (!el || !vv) return
    const wide = window.matchMedia("(min-width: 640px)")
    const update = () => {
      const kb = wide.matches ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      if (kb > 0) el.style.setProperty("--kb", `${kb}px`)
      else el.style.removeProperty("--kb")
    }
    update()
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    wide.addEventListener("change", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
      wide.removeEventListener("change", update)
    }
  }, [ref])
}

/** Drag handle for bottom sheets: drag down past 80px (or flick) to close; otherwise it springs back. */
function DragHandle({
  frameRef,
  closeRef,
  className,
}: {
  frameRef: React.RefObject<HTMLElement | null>
  closeRef: React.RefObject<HTMLButtonElement | null>
  className?: string
}) {
  const drag = React.useRef<{ y: number; t: number; dy: number } | null>(null)
  const end = () => {
    const d = drag.current
    const el = frameRef.current
    drag.current = null
    if (!d || !el) return
    const v = d.dy / Math.max(1, performance.now() - d.t)
    el.style.transition = ""
    if (d.dy > 80 || v > 0.6) closeRef.current?.click()
    else {
      el.style.transition = "transform 200ms var(--ease-enter)"
      el.style.transform = ""
    }
  }
  return (
    <div
      aria-hidden="true"
      data-slot="dialog-handle"
      className={cn(
        "flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1 active:cursor-grabbing sm:hidden",
        className,
      )}
      onPointerDown={(e) => {
        drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        const el = frameRef.current
        if (!d || !el) return
        d.dy = Math.max(0, e.clientY - d.y)
        el.style.transition = "none"
        el.style.transform = `translateY(${d.dy}px)`
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="h-1.5 w-10 rounded-full bg-line-strong" />
    </div>
  )
}

function DialogContent({
  className,
  frameClassName,
  children,
  size = "md",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  size?: keyof typeof sizes
  /** Classes for the card itself (background, border); `className` styles the scrolling body. */
  frameClassName?: string
  showCloseButton?: boolean
}) {
  const { t } = useLocale()
  const frameRef = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  useKeyboardInset(frameRef)
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={frameRef}
        data-slot="dialog-content"
        className={cn(frameClass, sizes[size], frameClassName)}
        {...props}
      >
        <DragHandle frameRef={frameRef} closeRef={closeRef} />
        <div data-slot="dialog-body" className={cn(bodyClass, className)}>
          {children}
        </div>
        <DialogPrimitive.Close
          ref={closeRef}
          data-slot="dialog-close"
          className={cn(
            "absolute top-3.5 right-3.5 z-20 flex size-10 items-center justify-center rounded-full bg-subtle text-muted-foreground transition-colors duration-micro outline-none after:absolute after:-inset-0.5 after:content-[''] hover:bg-pressed hover:text-foreground focus-visible:shadow-focus sm:top-5 sm:right-5 [&_svg]:size-[18px]",
            !showCloseButton && "sr-only",
          )}
          tabIndex={showCloseButton ? undefined : -1}
        >
          <XIcon />
          <span className="sr-only">{t({ en: "Close", km: "បិទ" })}</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

/** Sticky header: title + optional description. Leaves room on the right for the ✕. */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "sticky top-0 z-10 -mx-(--dp) flex flex-col gap-1 bg-popover px-(--dp) pt-2 pr-16 pb-1 sm:pt-(--dp)",
        // soft fade so scrolled content slips under the header instead of hitting a hard edge
        "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-3 after:bg-linear-to-b after:from-popover after:to-transparent",
        className,
      )}
      {...props}
    />
  )
}

/** Sticky footer: actions right-aligned on desktop; full-width and stacked (primary on top) on phones. */
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "sticky bottom-0 z-10 -mx-(--dp) mt-auto flex flex-col-reverse gap-2 bg-popover px-(--dp) pt-3 pb-[max(var(--dp),env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:pb-(--dp)",
        "*:data-[slot=button]:w-full sm:*:data-[slot=button]:w-auto",
        "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-3 before:bg-linear-to-t before:from-popover before:to-transparent",
        className,
      )}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "text-title-l text-foreground [&:lang(km)]:leading-[1.6] [[data-slot=dialog-body]>&]:pr-12",
        className,
      )}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-body-s text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        // confirm dialogs put title + description straight in the body: keep them as close as in a header
        "[[data-slot=dialog-title]+&]:-mt-2.5",
        className,
      )}
      {...props}
    />
  )
}

export {
  DragHandle,
  overlayClass,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
