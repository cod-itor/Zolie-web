import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { FollowersList } from "@/components/profile/followers-list"
import { FollowersCardSkeleton } from "@/components/profile/page-skeletons"

export const metadata: Metadata = { title: "Followers" }

export default async function FollowersPage({ params }: PageProps<"/u/[username]/followers">) {
  const username = decodeURIComponent((await params).username)
  return (
    <>
      <MobileHeader title={`@${username}`} backHref={`/u/${username}`} />
      <main className="mx-auto max-w-[520px] px-4 pt-2 pb-12 md:pt-10">
        <Suspense fallback={<FollowersCardSkeleton />}>
          <FollowersList username={username} />
        </Suspense>
      </main>
    </>
  )
}
