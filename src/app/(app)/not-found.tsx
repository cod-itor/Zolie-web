import { Compass } from "lucide-react"

import { NotFoundActions } from "@/components/layout/not-found-actions"
import { EmptyState } from "@/components/shared/bits"

/** notFound() inside the app (deleted post, unknown profile, old event link…) */
export default function AppNotFound() {
  return (
    <main className="flex min-h-[70dvh] items-center justify-center px-4">
      <EmptyState
        icon={<Compass />}
        title="This isn’t here anymore"
        description="The link may be broken, or the post, profile or event was removed."
        action={<NotFoundActions size="default" />}
      />
    </main>
  )
}
