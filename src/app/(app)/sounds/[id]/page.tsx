import { Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { Bookmark, Play, Send, SquarePlay } from "lucide-react"

import { ShareDialog } from "@/components/feed/share-dialog"
import { MobileHeader } from "@/components/layout/mobile-header"
import { Button } from "@/components/ui/button"
import { photo, users } from "@/mocks/users"

const CLIPS = [
  ["kampot-sunset", "River nights in Kampot", "48.2K"],
  ["floating-village", "Chong Kneas at dusk", "12.4K"],
  ["sunset-water", "Tonle Sap glow", "9.8K"],
  ["kampot-boats", "Boats coming home", "7.1K"],
  ["beach", "Otres beach walk", "5.5K"],
  ["waterfall-2", "Kbal Chhay drone", "3.2K"],
  ["kohrong-tree", "Koh Rong hut life", "2.9K"],
  ["temple-gold", "Wat Phnom inside", "1.4K"],
]

export const metadata = { title: "Evening on the Mekong · Sound" }

async function SoundBody({ params }: { params: Promise<{ id: string }> }) {
  await params
  return (
    <>
      <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex size-[124px] shrink-0 items-center justify-center rounded-[24px] bg-sunrise sm:size-[180px]">
          <span className="flex size-16 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-md">
            <Play className="ml-1 size-7 fill-current" />
          </span>
        </div>
        <div>
          <p className="text-overline text-brand-text uppercase">Sound</p>
          <h1 className="mt-1 text-h1">Evening on the Mekong</h1>
          <p className="mt-1.5 flex items-center gap-2 text-body-s text-muted-foreground">
            <Image
              src={users.bopha.avatarUrl}
              alt=""
              width={20}
              height={20}
              className="size-5 rounded-full object-cover"
            />
            <Link href={`/u/${users.bopha.username}`} className="hover:underline">
              Bopha Ly
            </Link>{" "}
            · 1:32 · Used in 2,104 clips
          </p>
          <div className="mt-4 flex gap-2">
            <Button asChild>
              <Link href="/clips/upload">
                <SquarePlay /> Use this sound
              </Link>
            </Button>
            <Button variant="outline">
              <Bookmark /> Save
            </Button>
            <ShareDialog url="/sounds/s_chapei" title="Bopha Ly">
              <Button variant="secondary" size="icon" aria-label="Share sound" className="bg-subtle text-foreground">
                <Send />
              </Button>
            </ShareDialog>
          </div>
        </div>
      </section>
      <div role="tablist" aria-label="Clips using this sound" className="mt-6 flex gap-4 border-b border-line">
        <button
          type="button"
          role="tab"
          aria-selected="true"
          className="-mb-px border-b-2 border-primary px-1 pb-2.5 text-title-s"
        >
          Top
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="false"
          className="px-1 pb-2.5 text-title-s text-muted-foreground"
        >
          Recent
        </button>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {CLIPS.map(([img, title, views]) => (
          <li key={img}>
            <Link
              href="/clips"
              className="group relative block aspect-[158/280] overflow-hidden rounded-[18px] outline-none focus-visible:shadow-focus"
            >
              <Image
                src={photo(img)}
                alt=""
                fill
                sizes="(min-width: 1024px) 160px, 45vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.7))] p-3 pt-10 text-white">
                <span className="block text-label-m">{title}</span>
                <span className="mt-1 flex items-center gap-1 text-label-s">
                  <Play className="size-3 fill-current" /> {views}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function SoundPage({ params }: PageProps<"/sounds/[id]">) {
  return (
    <>
      <MobileHeader title="Sound" backHref="/clips" />
      <main className="mx-auto max-w-[920px] px-4 pt-2 pb-12 md:px-8 md:pt-7">
        <Suspense fallback={<div className="h-[230px] animate-pulse rounded-[28px] bg-subtle" />}>
          <SoundBody params={params} />
        </Suspense>
      </main>
    </>
  )
}
