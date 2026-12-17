import { Suspense } from "react"
import type { Metadata } from "next"

import { FollowersList } from "@/components/profile/followers-list"
import { MobileHeader } from "@/components/layout/mobile-header"
import { getFollowers } from "@/lib/api"

export const metadata: Metadata = { title: "Followers" }

async function Content({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const people = await getFollowers(username)
  return <FollowersList people={people} username={decodeURIComponent(username)} />
}

export default function FollowersPage({ params }: PageProps<"/u/[username]/followers">) {
  return (
    <>
      <MobileHeader title="Followers" backHref="/home" />
      <main className="mx-auto max-w-[520px] px-4 pt-2 pb-12 md:pt-10">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-subtle" />}>
          <Content params={params} />
        </Suspense>
      </main>
    </>
  )
}
