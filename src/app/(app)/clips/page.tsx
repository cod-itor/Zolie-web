import { Suspense } from "react"
import type { Metadata } from "next"

import { ClipsFeed } from "@/components/clips/clips-feed"
import { getComments, getReels } from "@/lib/api"
import { moreFromCreator } from "@/mocks"

export const metadata: Metadata = { title: "Clips" }

async function Clips() {
  const [reels, comments] = await Promise.all([getReels(), getComments("r_kbal")])
  const clipComments = comments.map((c, i) => ({
    ...c,
    text:
      ["Need this trip asap 😍", "Which road did you take from Kampot?", "The colours 🔥", "Saving this"][i] ?? c.text,
    author: c.author,
  }))
  return <ClipsFeed reels={reels} comments={clipComments} more={moreFromCreator} />
}

export default function ClipsPage() {
  return (
    <Suspense
      fallback={<div className="mx-auto mt-24 aspect-[470/836] h-[70dvh] animate-pulse rounded-[28px] bg-subtle" />}
    >
      <Clips />
    </Suspense>
  )
}
