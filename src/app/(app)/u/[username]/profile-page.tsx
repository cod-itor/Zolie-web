import { ProfileTabContent, type ProfileTab } from "@/components/profile/profile-view"

/** Thin server wrapper for one profile tab; the shell (header, tabs) lives in (tabs)/layout.tsx. */
export async function ProfileRoute({ params, tab }: { params: Promise<{ username: string }>; tab: ProfileTab }) {
  const { username } = await params
  return <ProfileTabContent username={decodeURIComponent(username)} tab={tab} />
}
