import Image from "next/image"
import { MapPin } from "lucide-react"
import { cn } from "@/lib/utils"

import { photo } from "./assets"
import s from "./landing.module.css"
import { Avatar } from "./stage"
import { T } from "./t"
import { css } from "./ui"

/** Example posts (demo photos), shown as a slow marquee. Not real users or real numbers. */
const POSTS = [
  {
    img: "angkor-sunset",
    by: "dara",
    place: ["Siem Reap", "សៀមរាប"],
    text: ["Sunrise at Angkor Wat 🌅", "ព្រះអាទិត្យរះនៅអង្គរវត្ត 🌅"],
  },
  { img: "kampot-boats", by: "malis", place: ["Kampot", "កំពត"], text: ["Slow boats on the river", "ទូកយឺតៗនៅលើទន្លេ"] },
  {
    img: "kuyteav",
    by: "sophea",
    place: ["Phnom Penh", "ភ្នំពេញ"],
    text: ["Kuy teav before work 🍜", "គុយទាវមុនទៅធ្វើការ 🍜"],
  },
  { img: "kohrong-tree", by: "visal", place: ["Koh Rong", "កោះរ៉ុង"], text: ["Island weekend 🏝️", "ចុងសប្តាហ៍នៅកោះ 🏝️"] },
  { img: "market-umbrellas", by: "bopha", place: ["Battambang", "បាត់ដំបង"], text: ["Market morning", "ផ្សារពេលព្រឹក"] },
  {
    img: "waterfall-2",
    by: "dara",
    place: ["Mondulkiri", "មណ្ឌលគិរី"],
    text: ["Waterfall after the rain 💦", "ទឹកជ្រោះក្រោយភ្លៀង 💦"],
  },
  {
    img: "pubstreet-night",
    by: "chanthy",
    place: ["Siem Reap", "សៀមរាប"],
    text: ["Pub Street tonight 🎶", "Pub Street យប់នេះ 🎶"],
  },
  {
    img: "amok-plate",
    by: "nary",
    place: ["Phnom Penh", "ភ្នំពេញ"],
    text: ["Fish amok for lunch 🐟", "អាម៉ុកត្រីសម្រាប់អាហារថ្ងៃត្រង់ 🐟"],
  },
  {
    img: "floating-village",
    by: "sreypich",
    place: ["Tonlé Sap", "ទន្លេសាប"],
    text: ["Floating village, golden hour", "ភូមិបណ្តែតទឹកពេលថ្ងៃលិច"],
  },
  {
    img: "independence",
    by: "malis",
    place: ["Phnom Penh", "ភ្នំពេញ"],
    text: ["Evening at the Independence Monument", "ពេលល្ងាចនៅវិមានឯករាជ្យ"],
  },
  {
    img: "beach",
    by: "visal",
    place: ["Kep", "កែប"],
    text: ["Crab market, then the beach 🦀", "ផ្សារក្តាម រួចទៅឆ្នេរ 🦀"],
  },
  {
    img: "temple-gold",
    by: "bopha",
    place: ["Phnom Penh", "ភ្នំពេញ"],
    text: ["Pagoda in the late light", "វត្តនៅពេលរសៀល"],
  },
] as const

type Post = (typeof POSTS)[number]

function PostCard({ p }: { p: Post }) {
  return (
    <li className="w-[208px] shrink-0 snap-start rounded-[22px] border border-white/10 bg-white/[0.06] p-2 md:w-[232px]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-white/10">
        <Image src={photo(p.img)} alt="" fill sizes="232px" className="object-cover" />
        <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[11px] font-semibold text-white">
          <MapPin className="size-3" />
          <T en={p.place[0]} km={p.place[1]} kmClassName="leading-[1.3]" />
        </span>
      </div>
      <div className="flex items-start gap-2 px-1.5 pt-2.5 pb-1.5">
        <Avatar name={p.by} size={24} />
        <p className="min-w-0 text-[13px] leading-snug text-white/85">
          <T en={p.text[0]} km={p.text[1]} kmClassName="leading-[1.65]" />
        </p>
      </div>
    </li>
  )
}

function Row({ posts, duration, reverse }: { posts: readonly Post[]; duration: string; reverse?: boolean }) {
  return (
    <div className={cn("scrollbar-none overflow-hidden", s.marqueeScroller)}>
      <div className={cn("flex w-max", s.track, reverse && s.trackReverse)} style={css({ "--mdur": duration })}>
        <ul className="flex gap-4 pr-4">
          {posts.map((p) => (
            <PostCard key={p.img} p={p} />
          ))}
        </ul>
        {/* second copy makes the loop seamless; hidden from screen readers and dropped for reduced motion */}
        <ul className={cn("flex gap-4 pr-4", s.dup)} aria-hidden="true">
          {posts.map((p) => (
            <PostCard key={p.img} p={p} />
          ))}
        </ul>
      </div>
    </div>
  )
}

export function PlacesMarquee() {
  return (
    <section
      aria-labelledby="places-h"
      data-loop-scope
      className="relative overflow-hidden border-t border-white/10 bg-ink pt-12 pb-16 text-white md:pt-16 md:pb-20"
    >
      <h2 id="places-h" className={cn("px-4 text-center text-label-l text-white/70", s.reveal)}>
        <T en="Shared from every corner of Cambodia" km="ចែករំលែកពីគ្រប់ទិសទីនៃប្រទេសកម្ពុជា" kmClassName="text-km-body" />
        <span className="mt-1 block text-caption font-medium text-white/45">
          <T en="Example posts" km="ប្រកាសគំរូ" kmClassName="text-km-small" />
        </span>
      </h2>
      <div className={cn("relative mt-8 flex flex-col gap-4", s.marquee)}>
        <Row posts={POSTS.slice(0, 6)} duration="70s" />
        <Row posts={POSTS.slice(6)} duration="85s" reverse />
        {/* edge fades (static overlays, cheaper than a mask on a moving layer) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-[linear-gradient(90deg,#0d0620,transparent)] md:w-28"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-[linear-gradient(270deg,#0d0620,transparent)] md:w-28"
        />
      </div>
    </section>
  )
}
