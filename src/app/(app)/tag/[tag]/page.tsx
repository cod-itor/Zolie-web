import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { HashtagHeader, PhotoGrid, TabsRow } from "@/components/search/collection-header"
import { getTrendingHashtags } from "@/lib/api"
import { fullNumber } from "@/lib/format"

export const metadata: Metadata = { title: "Hashtag" }

async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag)
  const info = (await getTrendingHashtags()).find((h) => h.tag.toLowerCase() === tag.toLowerCase())
  return (
    <>
      <HashtagHeader tag={tag} posts={fullNumber(info?.postCount ?? 12_418)} clips="2,104" where="Phnom Penh" />
      <TabsRow tabs={["Top posts", "Recent", "Clips"]} />
      <PhotoGrid
        imgs={[
          "floating-village",
          "royal-palace",
          "independence",
          "sunset-water",
          "pubstreet-night",
          "market-umbrellas",
          "kampot-boats",
          "temple-gold",
          "beach",
        ]}
      />
    </>
  )
}

export default function TagPage({ params }: PageProps<"/tag/[tag]">) {
  return (
    <>
      <MobileHeader title="Hashtag" backHref="/search" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<div className="h-[170px] animate-pulse rounded-[28px] bg-subtle" />}>
          <Tag params={params} />
        </Suspense>
      </main>
    </>
  )
}
