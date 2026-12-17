"use client"

/**
 * /stories/* lives outside the (app) shell (full-screen), so it guards itself:
 * signed-out → /login?next=…, needs-profile → /signup/profile, suspended → notice, loading → dark screen.
 */
import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { SuspendedScreen } from "@/components/layout/app-gate"
import { InlineError } from "@/components/shared/data-states"
import { useSession } from "@/lib/auth/session"

export function StoriesGate({ children }: { children: React.ReactNode }) {
  const session = useSession()
  const { status } = session
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (status === "signed-out") router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (status === "needs-profile") router.replace("/signup/profile")
  }, [status, pathname, router])

  if (status === "ready") return <>{children}</>
  if (status === "suspended") return <SuspendedScreen />
  if (status === "error")
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink px-4">
        <InlineError error={session.error} onRetry={session.retry} className="w-full max-w-md" />
      </div>
    )
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-ink text-white/60" aria-busy="true">
      <Loader2 className="size-7 animate-spin" />
    </div>
  )
}
