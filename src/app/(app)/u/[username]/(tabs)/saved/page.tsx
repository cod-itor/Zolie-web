import { redirect } from "next/navigation"

/** Saved is now the default collection — keep old /u/{me}/saved links working. */
export default async function SavedRedirect({ params }: PageProps<"/u/[username]/saved">) {
  const { username } = await params
  redirect(`/u/${username}/collections/saved`)
}
