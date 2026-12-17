import { Suspense } from "react"
import Image from "next/image"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Bookmark, MapPin, Navigation, Send } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PhotoGrid, TabsRow } from "@/components/search/collection-header"
import { Button } from "@/components/ui/button"
import { getPlaces } from "@/lib/api"
import { compactNumber } from "@/lib/format"

export const metadata: Metadata = { title: "Place" }

async function PlaceBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const place = (await getPlaces()).find((p) => p.id === id)
  if (!place) notFound()
  return (
    <>
      <section className="overflow-hidden rounded-[28px] border border-line bg-surface">
        <div className="relative aspect-[3/1]">
          <Image src={place.coverUrl} alt="" fill priority sizes="920px" className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(13,6,32,0.6))]" />
          <h1 className="absolute bottom-4 left-5 text-display-l text-white">
            {place.nameEn}{" "}
            <span lang="km" className="font-khmer text-km-display">
              {place.nameKm}
            </span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 p-5">
          <p className="flex items-center gap-1.5 text-body-m text-muted-foreground">
            <MapPin className="size-4" /> {place.province} province · {compactNumber(place.postCount)} posts · 1.2K
            clips
          </p>
          <div className="ml-auto flex gap-2">
            <Button variant="outline">
              <Bookmark /> Save place
            </Button>
            <Button asChild>
              <a
                href={`https://www.google.com/maps/search/${encodeURIComponent(place.nameEn + " Cambodia")}`}
                target="_blank"
                rel="noreferrer"
              >
                <Navigation /> Directions
              </a>
            </Button>
            <Button variant="secondary" size="icon" aria-label="Share place" className="bg-subtle text-foreground">
              <Send />
            </Button>
          </div>
        </div>
      </section>
      <TabsRow tabs={["Top", "Recent", "Clips", "Events"]} />
      <PhotoGrid
        imgs={[
          "kampot-boats",
          "kampot-sunset",
          "bamboo-road",
          "waterfall-1",
          "sunset-water",
          "beach",
          "waterfall-2",
          "amok-plate",
          "market-umbrellas",
        ]}
      />
    </>
  )
}

export default function PlacePage({ params }: PageProps<"/place/[id]">) {
  return (
    <>
      <MobileHeader title="Place" backHref="/search?tab=places" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<div className="aspect-[3/1] animate-pulse rounded-[28px] bg-subtle" />}>
          <PlaceBody params={params} />
        </Suspense>
      </main>
    </>
  )
}
