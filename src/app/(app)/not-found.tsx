import { NotFoundState } from "@/components/shared/route-states"

/** notFound() inside the app (deleted post, unknown profile, old event link…) */
export default function AppNotFound() {
  return (
    <main className="flex min-h-[70dvh] items-center justify-center px-4 py-6 md:px-6">
      <NotFoundState />
    </main>
  )
}
