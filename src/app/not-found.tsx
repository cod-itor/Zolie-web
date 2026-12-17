import type { Metadata } from "next"

import { Logo } from "@/components/brand/logo"
import { LotusBand } from "@/components/brand/lotus"
import { NotFoundActions } from "@/components/layout/not-found-actions"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="px-5 py-5 md:px-10">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        <p
          className="text-[96px]/none font-extrabold tracking-[-0.06em] text-brand md:text-[128px]/none"
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="mt-4 text-h1 text-foreground">We couldn’t find that page</h1>
        <p className="mt-2 max-w-md text-body-l text-muted-foreground">
          It may have moved, or the link has a typo. Let’s get you back somewhere familiar.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <NotFoundActions />
        </div>
      </main>
      <LotusBand />
    </div>
  )
}
