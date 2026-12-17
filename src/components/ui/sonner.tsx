"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

/**
 * Toasts in the modal language: 18px radius, soft shadow, brand type, 18px icons.
 * On phones they sit above the floating bottom bar (and the home indicator) instead of under it.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme = "light" } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps["theme"]}
      className="toaster group"
      mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 100px)", left: 16, right: 16 }}
      icons={{
        success: <CircleCheckIcon className="size-[18px]" />,
        info: <InfoIcon className="size-[18px]" />,
        warning: <TriangleAlertIcon className="size-[18px]" />,
        error: <OctagonXIcon className="size-[18px]" />,
        loading: <Loader2Icon className="size-[18px] animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--zo-border-subtle)",
          "--border-radius": "18px",
          "--width": "380px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast gap-3! px-4! py-3.5! shadow-xl! font-sans!",
          title: "text-label-l!",
          description: "text-body-s! opacity-85",
          actionButton: "h-8! rounded-full! px-3.5! text-label-m! font-semibold!",
          cancelButton: "h-8! rounded-full! px-3.5! text-label-m!",
          closeButton: "border-line! bg-popover! text-muted-foreground!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
