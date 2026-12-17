import Link from "next/link"
import type { Metadata } from "next"
import { Lock } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Sneh is 18+" }

/** Shown to teen accounts (Figma: Sneh · Under 18). */
export default function SnehUnder18Page() {
  return (
    <>
      <MobileHeader title="Sneh" backHref="/home" />
      <main className="flex min-h-[calc(100dvh-60px)] items-center justify-center px-4 py-10 md:min-h-dvh">
        <div className="max-w-[460px] rounded-[32px] border border-line bg-surface p-8 text-center shadow-md">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-subtle text-muted-foreground">
            <Lock className="size-9" />
          </span>
          <h1 className="mt-5 text-h2">Sneh is for adults only</h1>
          <p className="mt-2 text-body-m text-muted-foreground">
            Your account says you’re under 18, so Sneh stays switched off. Everything else on Zolie — your feed, Clips,
            stories and events — works as usual.
          </p>
          <p className="mt-3 text-body-s text-faint">
            Think your birthday is wrong? Contact support and we’ll check it with you.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Button asChild>
              <Link href="/home">Back to home</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/settings/help">Contact support</Link>
            </Button>
          </div>
        </div>
      </main>
    </>
  )
}
