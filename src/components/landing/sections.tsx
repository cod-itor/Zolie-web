import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Ban,
  Calendar,
  Check,
  Flag,
  Globe,
  House,
  Languages,
  Lock,
  MapPin,
  MessageSquareText,
  Heart,
  Send,
  Shield,
  SquarePlay,
  Star,
  Users,
  Video,
  Camera,
  ChevronDown,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { Lotus, LotusBand, lotusPattern } from "@/components/brand/lotus"
import { EventCard } from "@/components/events/event-card"
import { PostCard } from "@/components/feed/post-card"
import { ReactionPicker } from "@/components/feed/reaction-picker"
import { ChatBubble } from "@/components/messages/chat-bubble"
import { UserAvatar } from "@/components/shared/user-avatar"
import { SnehCard } from "@/components/sneh/sneh-card"
import { StorySticker } from "@/components/stories/story-sticker"
import { Button } from "@/components/ui/button"
import { datingCards, events, messages, posts, reels, stories } from "@/mocks"

import { Glow } from "./hero"

const PROVINCES = [
  "Phnom Penh",
  "Siem Reap",
  "Battambang",
  "Kampot",
  "Kep",
  "Koh Kong",
  "Mondulkiri",
  "Ratanakiri",
  "Kampong Cham",
  "Takeo",
  "Kratie",
  "Preah Sihanouk",
]

/** Slow marquee of provinces (pauses on hover, stops for reduced motion). */
export function ProvinceStrip() {
  const row = (hidden?: boolean) => (
    <ul className="flex shrink-0 items-center gap-7 pr-7" aria-hidden={hidden}>
      {PROVINCES.map((p) => (
        <li key={p} className="flex items-center gap-2.5 text-title-m whitespace-nowrap text-white/85">
          <Lotus className="h-3 text-gold" color="#F5A524" /> {p}
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-label="Provinces" className="border-t border-white/10 bg-ink py-7 text-center">
      <p className="text-label-m text-white/55">People are sharing from every corner of Cambodia</p>
      <div className="group mt-3.5 flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <div className="flex animate-[marquee_60s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          {row()}
          {row(true)}
        </div>
      </div>
    </section>
  )
}

function BentoCard({
  kicker,
  icon: Icon,
  title,
  desc,
  tone = "light",
  className,
  iconClass,
  children,
  id,
}: {
  kicker: string
  icon: typeof House
  title: string
  desc: string
  tone?: "light" | "dark" | "sneh" | "khmer"
  className?: string
  iconClass?: string
  children?: React.ReactNode
  id?: string
}) {
  const dark = tone !== "light"
  return (
    <article
      id={id}
      className={cn(
        "relative flex min-h-[420px] flex-col overflow-hidden rounded-[32px] p-7",
        tone === "light" && "border border-line bg-surface",
        tone === "dark" && "bg-ink-raised text-white",
        tone === "sneh" && "bg-[linear-gradient(135deg,#f43f6e,#521aa6)] text-white",
        tone === "khmer" && "bg-[#24094f] text-white",
        className,
      )}
    >
      <p
        className={cn("flex items-center gap-1.5 text-overline uppercase", dark ? "text-white/80" : "text-brand-text")}
      >
        <Icon className={cn("size-4", iconClass)} /> {kicker}
      </p>
      <h3 className={cn("mt-2.5 max-w-[380px] text-h3", dark ? "text-white" : "text-foreground")}>{title}</h3>
      <p className={cn("mt-2 max-w-[380px] text-body-m", dark ? "text-white/85" : "text-muted-foreground")}>{desc}</p>
      <div className="relative mt-6 flex-1" aria-hidden="true">
        {children}
      </div>
    </article>
  )
}

export function Features() {
  const post = {
    ...posts[4],
    type: "PHOTO" as const,
    media: [{ ...posts[4].media[0], type: "IMAGE" as const }],
    caption: "Golden hour on the Preaek Tuek Chhu 🛶",
  }
  const story = stories[2].items[0].sticker!
  const thread = messages.c_sophea
  return (
    <section id="features" aria-labelledby="features-h" className="bg-canvas px-5 py-[72px] md:px-10 md:py-[120px]">
      <div className="mx-auto max-w-[1280px]">
        <div className="mx-auto flex max-w-[780px] flex-col items-center text-center">
          <p className="flex items-center gap-2 text-overline text-brand-text uppercase">
            <Lotus className="h-3.5" color="#F5A524" /> Everything in one account
          </p>
          <h2
            id="features-h"
            className="mt-4 text-[32px]/10 font-extrabold tracking-[-0.02em] text-balance md:text-display-l"
          >
            Built for how <span className="text-brand-text">Cambodia</span> shares, chats and goes out.
          </h2>
          <p className="mt-4 text-body-l text-muted-foreground">
            No more jumping between five apps. Post, watch, chat and plan your weekend in one place, in the language you
            think in.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <BentoCard
            className="md:col-span-2 xl:min-h-[460px]"
            kicker="Feed"
            icon={House}
            title="Share the moment, your way"
            desc="Photos, carousels, polls, audio and colourful text posts, with seven reactions, including 🙏 for a proper sampeah."
          >
            <div className="pointer-events-none absolute -top-2 right-0 hidden w-[640px] origin-top-right scale-[0.52] -rotate-3 shadow-lg md:block xl:-top-40 xl:scale-[0.6] [&_article]:shadow-lg">
              <PostCard post={post} />
            </div>
            <div className="pointer-events-none mx-auto w-[640px] origin-top-left scale-[0.47] md:hidden">
              <PostCard post={post} />
            </div>
            <div className="pointer-events-none absolute bottom-0 left-0 origin-bottom-left scale-[0.8] md:scale-100">
              <ReactionPicker value="ADORE" className="animate-none" />
            </div>
          </BentoCard>

          <BentoCard
            tone="dark"
            kicker="Clips"
            icon={SquarePlay}
            title="Clips up to 90 seconds"
            desc="Swipe through what’s happening in your city and reuse sounds you love."
          >
            <div className="absolute inset-x-0 bottom-[-40px] flex justify-center">
              {[reels[0], reels[1]].map((r, i) => (
                <div
                  key={r.id}
                  className={cn(
                    "relative h-[266px] w-[150px] overflow-hidden rounded-[18px] shadow-lg",
                    i === 0 ? "-rotate-6" : "mt-6 -ml-3 rotate-[5deg]",
                  )}
                >
                  <Image src={r.coverUrl} alt="" fill sizes="150px" className="object-cover" />
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/50 px-2 py-0.5 text-label-s">
                    ▶ {i ? "48.9K" : "12.4K"}
                  </span>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard
            kicker="Stories"
            icon={Star}
            iconClass="text-sun"
            title="24-hour stories"
            desc="Ask a question, add an emoji slider or count down to the boat races."
          >
            <ul className="flex gap-1.5">
              {stories.slice(0, 4).map((s, i) => (
                <li key={s.id} className="flex w-[64px] flex-col items-center gap-1">
                  <UserAvatar
                    src={s.author.avatarUrl}
                    alt=""
                    size={60}
                    ring={i === 0 ? "none" : s.closeFriends ? "close-friends" : "story"}
                  />
                  <span className="w-full truncate text-center text-caption">
                    {i === 0 ? "You" : s.author.username.split(".")[0]}
                  </span>
                </li>
              ))}
            </ul>
            <StorySticker sticker={story} preview className="absolute -bottom-10 left-0 scale-90 -rotate-3" />
          </BentoCard>

          <BentoCard
            kicker="Messages"
            icon={MessageSquareText}
            iconClass="text-mekong"
            title="Chats that feel like home"
            desc="Voice notes, photos, shared posts and group chats for the whole family."
          >
            <div className="flex flex-col gap-2">
              <ChatBubble message={{ ...thread[0], text: "ញ៉ាំបាយហើយឬនៅ? 😄" }} mine={false} showMeta={false} />
              <ChatBubble message={{ ...thread[5], text: "Not yet! Banh chok? 🍜" }} mine showMeta={false} />
              <ChatBubble message={{ ...thread[0], type: "VOICE", durationMs: 24_000 }} mine={false} showMeta={false} />
            </div>
          </BentoCard>

          <BentoCard
            kicker="Events"
            icon={Calendar}
            iconClass="text-pink"
            title="What’s on this weekend"
            desc="Festivals, night markets and gigs near you. See which friends are going."
          >
            <EventCard
              event={events[0]}
              interactive={false}
              className="absolute -bottom-20 left-0 w-full max-w-[300px] rotate-2 shadow-md"
            />
          </BentoCard>

          <BentoCard
            id="sneh"
            tone="sneh"
            className="md:col-span-2 md:min-h-[420px]"
            kicker="Sneh · 18+"
            icon={Heart}
            title="Five thoughtful picks a day"
            desc="Sneh lives apart from your feed. Distance shows as a range, never your exact spot, and you can pause any time."
          >
            <Glow className="-top-24 right-0 size-[360px] bg-[#ffdb8c]/35 blur-[100px]" />
            <ul className="relative flex max-w-[300px] flex-wrap gap-2 md:mt-10 md:max-w-[380px]">
              {["Verified photos", "Hidden from your feed", "Pause anytime"].map((c) => (
                <li
                  key={c}
                  className="flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 text-label-m backdrop-blur-md"
                >
                  <Check className="size-3.5" /> {c}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex justify-center md:absolute md:-top-[150px] md:right-6 md:mt-0">
              <div className="w-[460px] origin-top scale-[0.62] md:rotate-3">
                <SnehCard card={datingCards[0]} static />
              </div>
            </div>
          </BentoCard>

          <BentoCard
            tone="khmer"
            kicker="Bilingual"
            icon={Languages}
            title="Speaks Khmer and English"
            desc="Switch any time. Khmer text gets extra line height so nothing gets cut off."
          >
            <Glow className="right-[-60px] bottom-[-60px] size-[260px] bg-[#f5a524]/30 blur-[90px]" />
            <p lang="km" className="text-gold font-display-km text-[96px] leading-[1.45]">
              ខ្មែរ
            </p>
            <div className="absolute right-0 bottom-0 flex gap-0.5 rounded-full border border-white/15 bg-white/10 p-[3px]">
              <span className="flex h-[34px] items-center rounded-full px-3.5 text-label-m text-white/80">EN</span>
              <span
                lang="km"
                className="flex h-[34px] items-center rounded-full bg-gold px-3.5 font-khmer text-km-label text-ink"
              >
                ខ្មែរ
              </span>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  )
}

const ARCHES = [
  { img: "bayon-face", label: "Siem Reap", h: "h-[150px] sm:h-[220px] md:h-[285px]" },
  { img: "royal-palace", label: "Phnom Penh", h: "h-[186px] sm:h-[272px] md:h-[352px]" },
  { img: "kampot-boats", label: "Kampot", h: "h-[166px] sm:h-[244px] md:h-[315px]" },
  { img: "market-umbrellas", label: "Battambang", h: "h-[138px] sm:h-[203px] md:h-[262px]" },
]

export function MadeInCambodia() {
  return (
    <section
      id="made-in-cambodia"
      aria-labelledby="made-h"
      className="overflow-hidden bg-cream px-5 py-[72px] md:px-10 md:py-[120px]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-12 xl:flex-row xl:justify-between xl:gap-[72px]">
        <div className="w-full xl:max-w-[460px]">
          <p className="flex items-center gap-2 text-overline text-[#9a5b00] uppercase">
            <Lotus className="h-3.5" color="#E0901A" /> Made in Cambodia
          </p>
          <h2 id="made-h" className="mt-4 text-[32px]/10 font-extrabold tracking-[-0.02em] text-ink md:text-display-l">
            From Angkor to the Mekong, your feed looks like home.
          </h2>
          <p className="mt-5 text-body-l text-[#5b4a6b]">
            Zolie is designed and built in Phnom Penh. Local places, local festivals, local food, and a team that
            answers support in Khmer.
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-4 sm:max-w-[420px]">
            {[
              ["25", "provinces on the map"],
              ["2", "languages, one tap apart"],
              ["90s", "clips, made for data plans"],
            ].map(([n, l]) => (
              <div key={n}>
                <dt className="sr-only">{l}</dt>
                <dd className="text-gold-deep text-[32px] leading-10 font-extrabold md:text-[44px] md:leading-[52px]">
                  {n}
                </dd>
                <dd className="text-body-s text-[#5b4a6b]">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="flex w-full max-w-[720px] items-end justify-center gap-2.5 md:gap-5">
          {ARCHES.map((a) => (
            <li
              key={a.img}
              className="flex-1 rounded-t-full rounded-b-[28px] border-[1.5px] border-[#f5a524]/55 p-1.5 md:p-2"
            >
              <figure className={cn("relative overflow-hidden rounded-t-full rounded-b-[22px]", a.h)}>
                <Image
                  src={`/images/photos/${a.img}.webp`}
                  alt={a.label}
                  fill
                  sizes="(min-width: 768px) 170px, 25vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(13,6,32,0.75))]" />
                <figcaption className="absolute bottom-3 left-3 hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-label-s text-white backdrop-blur-md sm:flex">
                  <MapPin className="size-3.5" /> {a.label}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const SAFETY = [
  { icon: Lock, title: "Private by default", text: "Choose public or private when you sign up. Change it any time." },
  { icon: Users, title: "Close friends", text: "Share some stories only with the people you pick." },
  { icon: Ban, title: "Block and restrict", text: "Stop someone quietly, without them getting a notice." },
  { icon: Flag, title: "Reports that get read", text: "A local team reviews reports, usually within 24 hours." },
]

export function Safety() {
  return (
    <section
      id="safety"
      aria-labelledby="safety-h"
      className="relative isolate overflow-hidden bg-ink px-5 py-[72px] text-white md:px-10 md:py-[120px]"
    >
      <Glow className="-top-[120px] -left-[160px] -z-10 size-[520px] bg-[#7c3aed]/45 blur-[160px]" />
      <Glow className="top-[200px] -right-[120px] -z-10 size-[420px] bg-[#f43f6e]/25 blur-[160px]" />
      <div className="mx-auto max-w-[1280px]">
        <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
          <p className="flex items-center gap-2 text-overline text-white/75 uppercase">
            <Shield className="size-4" /> Safety, built in
          </p>
          <h2 id="safety-h" className="mt-4 text-[32px]/10 font-extrabold tracking-[-0.02em] md:text-display-l">
            You decide who sees you.
          </h2>
          <p className="mt-4 text-body-l text-white/75">
            Private accounts, close friends, message filters and real people reviewing reports in Khmer and English.
          </p>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SAFETY.map((s) => (
            <li key={s.title} className="rounded-[24px] border border-white/10 bg-white/[0.06] p-6">
              <span className="flex size-11 items-center justify-center rounded-[14px] bg-gold text-ink">
                <s.icon className="size-[22px]" />
              </span>
              <h3 className="mt-4 text-title-l">{s.title}</h3>
              <p className="mt-1.5 text-body-m text-white/70">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function JoinCta() {
  return (
    <section aria-labelledby="join-h" className="bg-ink px-4 pt-6 pb-14 md:px-10 md:pt-10 md:pb-24">
      <div className="relative isolate mx-auto flex max-w-[1280px] flex-col items-center overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#6d28d9,#be185d_55%,#e11d48)] px-5 py-12 text-center text-white md:rounded-[40px] md:px-16 md:py-[88px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ backgroundImage: lotusPattern("#ffffff", 0.09) }}
        />
        <Glow className="-top-[220px] right-[-100px] -z-10 size-[520px] bg-[#ffdb8c]/30 blur-[140px]" />
        <p lang="km" className="font-display-km text-[40px] leading-[1.45] md:text-[72px]">
          ចូលរួមជាមួយយើង
        </p>
        <h2 id="join-h" className="mt-1 text-[30px]/9 font-extrabold tracking-[-0.02em] md:text-display-l">
          Your people are already here.
        </h2>
        <p className="mt-4 max-w-[560px] text-body-l text-white/90">
          Free to join and takes about a minute. Sign up with your phone number or email.
        </p>
        <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button size="lg" variant="white" asChild>
            <Link href="/signup">
              Create your free account <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="glass" asChild>
            <Link href="/login">I already have an account</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

const FOOTER = [
  ["Product", ["Feed", "Clips", "Stories", "Events", "Sneh"]],
  ["Company", ["About us", "Careers", "Press kit", "Blog"]],
  ["Help", ["Help centre", "Safety centre", "Contact us", "Report a problem"]],
  ["Legal", ["Terms", "Privacy", "Community rules", "Cookies"]],
] as const

export function SiteFooter() {
  return (
    <footer className="relative bg-[#08031a] px-5 pt-14 pb-10 text-white md:px-10 md:pt-16">
      <LotusBand className="absolute inset-x-0 top-0" />
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-col gap-10 xl:flex-row xl:justify-between">
          <div className="max-w-[320px]">
            <Logo href="/" wordmarkClassName="text-white" />
            <p className="mt-4 text-body-m text-white/65">
              Feed, Clips, stories, chats, events and Sneh. One app for everything Cambodia shares.
            </p>
            <ul className="mt-4 flex gap-2">
              {[
                [Globe, "Website"],
                [Video, "YouTube"],
                [Camera, "Instagram"],
                [Send, "Telegram"],
              ].map(([Icon, label]) => {
                const I = Icon as typeof Globe
                return (
                  <li key={label as string}>
                    <a
                      href="#"
                      aria-label={label as string}
                      className="flex size-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.08] outline-none hover:bg-white/15 focus-visible:shadow-focus"
                    >
                      <I className="size-[18px]" />
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4 xl:gap-[72px]">
            {FOOTER.map(([h, items]) => (
              <div key={h}>
                <h2 className="text-title-s">{h}</h2>
                <ul className="mt-3.5 flex flex-col gap-3.5">
                  {items.map((i) => (
                    <li key={i}>
                      <a href="#" className="text-body-m text-white/62 hover:text-white">
                        {i}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body-s text-white/55">© 2026 Zolie. Made with care in Phnom Penh.</p>
          <button
            type="button"
            className="flex h-10 items-center gap-1.5 self-start rounded-full border border-white/12 bg-white/[0.08] px-3.5 text-label-m text-white/85"
          >
            <Globe className="size-4" /> English <ChevronDown className="size-4" />
          </button>
        </div>
      </div>
    </footer>
  )
}
