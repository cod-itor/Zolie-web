"use client"

import { useEffect } from "react"

import { RouteErrorState } from "@/components/shared/route-states"
import { useOnline } from "@/hooks/use-online"

/** Shown when a page in the app fails to load (Figma: Home · Error). */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const online = useOnline()

  useEffect(() => {
    console.error(error)
  }, [error])

  // Try again by itself as soon as the connection comes back
  useEffect(() => {
    if (online) return
    const onBack = () => retry()
    window.addEventListener("online", onBack, { once: true })
    return () => window.removeEventListener("online", onBack)
  }, [online, retry])

  return (
    <main className="flex min-h-[70dvh] items-center justify-center px-4 py-6 md:px-6">
      <RouteErrorState retry={retry} online={online} />
    </main>
  )
}
