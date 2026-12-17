import { ProfileRoute } from "../../profile-page"

export const metadata = { title: "Profile" }

export default function Page({ params }: PageProps<"/u/[username]/collections">) {
  return <ProfileRoute params={params} tab="collections" />
}
