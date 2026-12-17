import Link from "next/link"
import { Compass } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"

/** notFound() inside the app (deleted post, unknown profile, old event link…) */
export default function AppNotFound() {
  return (
    <main className="flex min-h-[70dvh] items-center justify-center px-4">
      <EmptyState
        icon={<Compass />}
        title="This isn’t here anymore"
        description="The link may be broken, or the post, profile or event was removed."
        action={
          <>
            <Button asChild>
              <Link href="/home">Back to home</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/search">Search Zolie</Link>
            </Button>
          </>
        }
      />
    </main>
  )
}
