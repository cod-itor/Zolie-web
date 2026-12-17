import { ProfileView, type ProfileTab } from "@/components/profile/profile-view"

/** Thin server wrapper: the profile is fetched in the browser (the token lives there). */
export async function ProfileRoute({ params, tab }: { params: Promise<{ username: string }>; tab: ProfileTab }) {
  const { username } = await params
  return <ProfileView username={decodeURIComponent(username)} tab={tab} />
}
