import { Suspense } from "react"

import { ProfileSkeleton } from "@/components/profile/page-skeletons"
import { ProfileShell } from "@/components/profile/profile-view"

/** Profile chrome stays mounted across Posts / Clips / Saved / Collections; only the page below swaps. */
export default function ProfileTabsLayout({ params, children }: LayoutProps<"/u/[username]">) {
  // Params + ProfileShell's usePathname() are runtime data → both stay inside the Suspense boundary
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Shell params={params}>{children}</Shell>
    </Suspense>
  )
}

async function Shell({ params, children }: { params: Promise<{ username: string }>; children: React.ReactNode }) {
  const { username } = await params
  return <ProfileShell username={decodeURIComponent(username)}>{children}</ProfileShell>
}
