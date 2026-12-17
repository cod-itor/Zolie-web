import { ProfileRoute } from "../profile-page"

export const metadata = { title: "Profile" }

export default function Page({ params }: PageProps<"/u/[username]/saved">) {
  return <ProfileRoute params={params} tab="saved" />
}
