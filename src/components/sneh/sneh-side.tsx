import Image from "next/image"
import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import { PanelHeader } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { likesYou, snehMatches } from "@/mocks/more"

export function SnehSide() {
  return (
    <aside aria-label="Sneh activity" className="sticky top-7 hidden h-fit w-[344px] shrink-0 flex-col gap-7 xl:flex">
      <section className="flex flex-col gap-3.5">
        <PanelHeader title="New matches" href="/sneh/matches" />
        <ul className="flex gap-3">
          {snehMatches.map((m) => (
            <li key={m.id}>
              <Link href="/sneh/matches" className="flex w-[76px] flex-col items-center gap-1.5 text-caption">
                <UserAvatar src={m.card.photos[0]} alt="" size={64} ring="story" />
                {m.card.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3.5">
        <PanelHeader title={`Likes you · ${likesYou.length}`} href="/sneh/likes" />
        <ul className="grid grid-cols-4 gap-2">
          {likesYou.map((src) => (
            <li key={src} className="relative aspect-[78/104] overflow-hidden rounded-[14px]">
              <Image src={src} alt="Someone who liked you" fill sizes="80px" className="object-cover" />
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 text-title-m">
          <ShieldCheck className="size-5 text-brand-text" /> Date safely
        </h2>
        <p className="mt-2 text-body-s text-muted-foreground">
          Distance shows as a range, never your exact location. Meet in public and tell a friend.
        </p>
        <Link href="/settings/help" className="mt-2 inline-block text-label-m text-brand-text hover:underline">
          Safety tips
        </Link>
      </section>
    </aside>
  )
}
