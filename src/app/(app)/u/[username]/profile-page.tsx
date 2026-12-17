import { Suspense } from "react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Ellipsis } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { Collections, PostGrid, PrivateNotice, ProfileHeader, type ProfileTab } from "@/components/profile/profile-view"
import { Skeleton } from "@/components/ui/skeleton"
import { getProfile, getProfileGrid } from "@/lib/api"

async function ProfileContent({ params, tab }: { params: Promise<{ username: string }>; tab: ProfileTab }) {
  const { username } = await params
  const profile = await getProfile(decodeURIComponent(username))
  if (!profile) notFound()
  const locked = profile.isPrivate && !profile.isFollowing && !profile.isMe
  if (!profile.isMe && (tab === "saved" || tab === "collections")) notFound()
  const grid = await getProfileGrid(profile.username)
  return (
    <>
      <MobileHeader
        title={profile.username}
        backHref="/home"
        actions={
          <Link
            href="/settings"
            aria-label="More"
            className="flex size-11 items-center justify-center rounded-full hover:bg-subtle"
          >
            <Ellipsis className="size-6" />
          </Link>
        }
      />
      <main className="mx-auto max-w-[834px] px-4 pt-2 pb-12 md:px-0 md:pt-6">
        <ProfileHeader profile={profile} tab={tab} />
        {locked ? (
          <PrivateNotice profile={profile} />
        ) : tab === "posts" ? (
          <PostGrid items={grid} />
        ) : tab === "clips" ? (
          <PostGrid items={grid.filter((_, i) => i % 2 === 0).concat(grid.slice(1, 4))} aspect="tall" />
        ) : tab === "saved" ? (
          <PostGrid items={[...grid].reverse().slice(0, 9)} />
        ) : (
          <Collections />
        )}
      </main>
    </>
  )
}

function ProfileSkeleton() {
  return (
    <main className="mx-auto max-w-[834px] px-4 pt-6 md:px-0" aria-busy="true">
      <Skeleton className="aspect-[834/240] w-full rounded-[28px]" />
      <div className="mt-4 flex items-end gap-5 px-6">
        <Skeleton className="-mt-16 size-32 rounded-full border-4 border-background" />
        <Skeleton className="h-9 w-56 rounded-full" />
      </div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="aspect-square rounded-[16px]" />
        ))}
      </div>
    </main>
  )
}

export function ProfileRoute({ params, tab }: { params: Promise<{ username: string }>; tab: ProfileTab }) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent params={params} tab={tab} />
    </Suspense>
  )
}
