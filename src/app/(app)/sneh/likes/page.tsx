import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { Heart } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehSide } from "@/components/sneh/sneh-side"
import { Button } from "@/components/ui/button"
import { av } from "@/mocks/users"

export const metadata: Metadata = { title: "Likes you · Sneh" }

const LIKES = [
  { name: "Malis", age: 24, img: av("malis"), note: "Liked your photo" },
  { name: "Nary", age: 27, img: av("nary"), note: "“Coffee in Kampot?”" },
  { name: "Chanthy", age: 26, img: av("chanthy"), note: "Liked your prompt" },
  { name: "Bopha", age: 24, img: av("bopha"), note: "Liked your photo" },
]

export default function LikesPage() {
  return (
    <>
      <MobileHeader title="Likes you" backHref="/sneh" />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="min-w-0 flex-1 xl:max-w-[640px]">
          <SnehHeader active="likes" />
          <p className="mt-5 text-body-m text-muted-foreground">
            These people already liked you. Like them back to match instantly.
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {LIKES.map((l) => (
              <li key={l.name} className="overflow-hidden rounded-[24px] border border-line bg-surface">
                <div className="relative aspect-[4/5]">
                  <Image
                    src={l.img}
                    alt={`${l.name}, ${l.age}`}
                    fill
                    sizes="(min-width: 768px) 300px, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.8))] p-3 pt-10 text-white">
                    <p className="text-title-l">
                      {l.name}, {l.age}
                    </p>
                    <p className="text-caption text-white/85">{l.note}</p>
                  </div>
                </div>
                <div className="p-2">
                  <Button className="w-full" asChild>
                    <Link href="/sneh/matches">
                      <Heart /> Like back
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </main>
        <SnehSide />
      </div>
    </>
  )
}
