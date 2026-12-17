"use client"

import { useCallback, useState } from "react"
import Link from "next/link"

import { GoogleMark } from "@/components/auth/fields"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer"
import { useMediaQuery } from "@/hooks/use-media-query"

import { GateContext, type Gate, type GateIntent } from "./auth-gate"

const TITLES: Record<GateIntent["action"], string> = {
  react: "Join Zolie to react 💜",
  comment: "Join Zolie to comment",
  follow: "Join Zolie to follow",
  save: "Join Zolie to save posts",
  vote: "Join Zolie to vote",
  message: "Join Zolie to message",
  more: "Join Zolie to see more",
}

/**
 * Guest browsing (Figma: Guest · Join prompt). Wrap read-only pages with this:
 * actions that need an account open a join prompt instead — a dialog on
 * desktop, a bottom sheet on phones. Links into signed-in pages are caught too.
 */
export function GuestGate({ children }: { children: React.ReactNode }) {
  const [intent, setIntent] = useState<GateIntent | null>(null)
  const [open, setOpen] = useState(false)
  const isDesktop = useMediaQuery("(min-width: 768px)", true)

  const gate = useCallback<Gate>((i) => {
    setIntent(i)
    setOpen(true)
    return true
  }, [])

  const title = intent
    ? intent.action === "follow" && intent.name
      ? `Join Zolie to follow ${intent.name}`
      : TITLES[intent.action]
    : TITLES.more
  const body =
    "Guests can look around. To react, comment, follow or message, create a free account — it takes a minute."

  const actions = (
    <div className="flex w-full flex-col gap-3">
      <Button size="lg" asChild>
        <Link href="/signup">Create account</Link>
      </Button>
      {isDesktop ? (
        <Button size="lg" variant="outline" asChild>
          <Link href="/login">Log in</Link>
        </Button>
      ) : (
        <Button size="lg" variant="outline" asChild>
          <Link href="/signup">
            <GoogleMark /> Continue with Google
          </Link>
        </Button>
      )}
    </div>
  )

  return (
    <GateContext.Provider value={gate}>
      {/* Catch links that lead into signed-in pages (profiles, post pages, stories…) */}
      <div
        className="contents"
        onClickCapture={(e) => {
          const a = (e.target as HTMLElement).closest("a[href]")
          if (!a || a.closest("[data-guest-ok]")) return
          const href = a.getAttribute("href") ?? ""
          if (!href.startsWith("/") || /^\/(login|signup|guest|forgot-password)(\/|$|\?)/.test(href) || href === "/")
            return
          e.preventDefault()
          e.stopPropagation()
          gate({ action: "more" })
        }}
      >
        {children}
      </div>

      {isDesktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-[400px] items-center p-7 text-center sm:max-w-[400px]">
            <LogoMark className="mx-auto size-14" title="" />
            <DialogTitle className="text-h3">{title}</DialogTitle>
            <DialogDescription className="-mt-2 text-body-m">{body}</DialogDescription>
            {actions}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mx-auto rounded-full px-3 py-1 text-label-m text-muted-foreground hover:text-foreground"
            >
              Keep browsing
            </button>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent className="rounded-t-[28px] px-6 pb-[max(24px,env(safe-area-inset-bottom))] text-center">
            <DrawerTitle className="mt-5 text-h2 text-foreground">Like what you see?</DrawerTitle>
            <DrawerDescription className="mx-auto mt-2 mb-6 max-w-[300px] text-body-m text-muted-foreground">
              {intent?.name
                ? `Create a free account to react, comment and follow ${intent.name}.`
                : "Create a free account to react, comment and follow people you like."}
            </DrawerDescription>
            {actions}
            <Link
              href="/login"
              className="mx-auto mt-4 rounded-full px-3 py-1 text-label-m text-brand-text hover:underline"
            >
              I already have an account
            </Link>
          </DrawerContent>
        </Drawer>
      )}
    </GateContext.Provider>
  )
}
