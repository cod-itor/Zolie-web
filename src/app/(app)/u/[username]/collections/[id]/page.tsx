import type { Metadata } from "next"

import { CollectionDetail, SavedCollection } from "@/components/profile/collections"

export const metadata: Metadata = { title: "Collection" }

export default async function CollectionPage({ params }: PageProps<"/u/[username]/collections/[id]">) {
  const { username, id } = await params
  const name = decodeURIComponent(username)
  // "saved" = the default collection (everything bookmarked); real collection ids are UUIDs
  return id === "saved" ? <SavedCollection username={name} /> : <CollectionDetail id={id} username={name} />
}
