import type { Metadata } from "next"

import { CollectionDetail } from "@/components/profile/collections"

export const metadata: Metadata = { title: "Collection" }

export default async function CollectionPage({ params }: PageProps<"/u/[username]/collections/[id]">) {
  const { username, id } = await params
  return <CollectionDetail id={id} username={decodeURIComponent(username)} />
}
