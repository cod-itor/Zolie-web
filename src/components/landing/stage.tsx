import Image from "next/image"
import {
  Bell,
  ChevronLeft,
  Heart,
  House,
  Lock,
  MapPin,
  MessageCircle,
  Mic,
  Play,
  Plus,
  SquarePlay,
  User,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

import { LogoMark } from "@/components/brand/logo"
import { REACTIONS } from "@/lib/reactions"

import { av, photo } from "./assets"
import s from "./landing.module.css"
import { T } from "./t"

const css = (v: Record<string, string | number>) => v as React.CSSProperties

/** Small round photo */
export function Avatar({ name, size, className }: { name: string; size: number; className?: string }) {
  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden rounded-full bg-[#e3dcf0]", className)}
      style={{ width: size, height: size }}
    >
      <Image src={av(name)} alt="" fill sizes={`${size}px`} className="object-cover" />
    </span>
  )
}

/* ─────────────────────────────── Phone screens (light app UI, like the real app) ─────────────────────────────── */

function FeedScreen() {
  return (
    <div className="relative h-full bg-[#f4f0fc] text-[#170b2e]">
      <div className={cn("flex h-full flex-col", s.feedIn)}>
        <div className="flex items-center gap-1.5 px-3.5 pt-8 pb-2">
          <LogoMark className="size-6" title="" />
          <span className="text-[17px] font-bold tracking-[-0.04em]">zolie</span>
          <Bell className="ml-auto size-[18px] text-[#5a4f73]" />
        </div>
        <ul className="flex gap-2.5 px-3.5 py-1.5">
          {(["sreypich", "dara", "malis", "visal", "bopha"] as const).map((n, i) => (
            <li key={n} className="relative flex size-[42px] shrink-0 items-center justify-center">
              {i > 0 && (
                <span
                  className={cn(
                    "absolute inset-0 rounded-full bg-[conic-gradient(#f5a524,#f43f6e,#7b2ff2,#f5a524)]",
                    i === 1 && s.ring,
                  )}
                />
              )}
              <span className="relative rounded-full bg-[#f4f0fc] p-[2px]">
                <Avatar name={n} size={34} />
              </span>
              {i === 0 && (
                <span className="absolute right-0 bottom-0 flex size-4 items-center justify-center rounded-full border-2 border-[#f4f0fc] bg-[#7b2ff2] text-white">
                  <Plus className="size-2.5" strokeWidth={3} />
                </span>
              )}
            </li>
          ))}
        </ul>
        <article className="mx-2.5 mt-1.5 overflow-hidden rounded-[18px] bg-white shadow-[0_1px_3px_rgb(23_11_46/0.08)]">
          <div className="flex items-center gap-2 p-2.5">
            <Avatar name="malis" size={30} />
            <div className="min-w-0 leading-tight">
              <p className="text-[12px] font-bold">Malis Chea</p>
              <p className="flex items-center gap-0.5 text-[10px] text-[#6e6388]">
                <MapPin className="size-2.5" /> Kampot · 2h
              </p>
            </div>
          </div>
          <p className="px-2.5 pb-2 text-[11px] leading-snug">Golden hour on the Preaek Tuek Chhu 🛶</p>
          <div className="relative aspect-[4/3.4]">
            <Image src={photo("kampot-sunset")} alt="" fill loading="eager" sizes="250px" className="object-cover" />
            {/* like: burst ring + heart, on the phone's 16s clock */}
            <span
              className={cn("absolute inset-0 m-auto size-16 rounded-full border-[3px] border-white", s.likeRing)}
            />
            <span className={cn("absolute inset-0 m-auto flex size-16 items-center justify-center", s.likePop)}>
              <Heart className="size-14 fill-white text-white drop-shadow-[0_4px_12px_rgb(0_0_0/0.35)]" />
            </span>
          </div>
          <div className="flex items-center gap-2 px-2.5 py-2 text-[10px] text-[#5a4f73]">
            <span className="flex -space-x-1 text-[13px]">
              <span>😍</span>
              <span>💜</span>
              <span>🙏</span>
            </span>
            {/* the count rolls up as the heart lands (demo post, demo number) */}
            <span className="font-semibold text-[#170b2e] tabular-nums">
              <span className={s.roll}>
                <span className={s.rollStrip}>
                  <span>
                    <T en="128" km="១២៨" />
                  </span>
                  <span>
                    <T en="129" km="១២៩" />
                  </span>
                </span>
              </span>
            </span>
            <span className="truncate">
              <T en="· dara.pp and friends" km="· dara.pp និងមិត្តភក្តិ" kmClassName="text-[10px] leading-[1.6]" />
            </span>
          </div>
        </article>
        <TabBar active="home" />
      </div>
      <FeedSkeleton />
    </div>
  )
}

/** Grey placeholder of the feed shown for the phone's first ~0.9 s, then it fades away (one shot). */
function FeedSkeleton() {
  const bar = "rounded-full bg-[#e3dcf0]"
  return (
    <div aria-hidden="true" className={cn("flex flex-col bg-[#f4f0fc] px-3.5 pt-8", s.skeleton)}>
      <div className="flex items-center gap-2 pb-2">
        <span className="size-6 rounded-[8px] bg-[#e3dcf0]" />
        <span className={cn("h-3 w-14", bar)} />
        <span className="ml-auto size-[18px] rounded-full bg-[#e3dcf0]" />
      </div>
      <div className="flex gap-2.5 py-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="size-[42px] shrink-0 rounded-full bg-[#e3dcf0]" />
        ))}
      </div>
      <div className="-mx-1 mt-1.5 overflow-hidden rounded-[18px] bg-white p-2.5">
        <div className="flex items-center gap-2">
          <span className="size-[30px] rounded-full bg-[#e3dcf0]" />
          <span className="flex flex-col gap-1.5">
            <span className={cn("h-2.5 w-20", bar)} />
            <span className={cn("h-2 w-12", bar)} />
          </span>
        </div>
        <span className={cn("mt-3 block h-2.5 w-40", bar)} />
        <span className="-mx-2.5 mt-2.5 block aspect-[4/3.4] bg-[#ece6f6]" />
        <span className={cn("mt-2.5 block h-2.5 w-28", bar)} />
      </div>
    </div>
  )
}

function TabBar({ active, dark }: { active: "home" | "chat"; dark?: boolean }) {
  return (
    <div
      className={cn(
        "mx-2.5 mt-auto mb-3 flex h-11 items-center justify-around rounded-full shadow-[0_6px_18px_-6px_rgb(23_11_46/0.25)]",
        dark ? "bg-white/90" : "bg-white",
      )}
    >
      <House className={cn("size-[18px]", active === "home" ? "text-[#7b2ff2]" : "text-[#5a4f73]")} />
      <SquarePlay className="size-[18px] text-[#5a4f73]" />
      <span className="flex size-8 items-center justify-center rounded-full bg-[#7b2ff2] text-white">
        <Plus className="size-4" />
      </span>
      <MessageCircle className={cn("size-[18px]", active === "chat" ? "text-[#7b2ff2]" : "text-[#5a4f73]")} />
      <User className="size-[18px] text-[#5a4f73]" />
    </div>
  )
}

function ClipsScreen() {
  return (
    <div className="relative h-full bg-black">
      <Image src="/images/landing/clips-phone.webp" alt="" fill sizes="250px" className="object-cover" />
      {/* the screenshot's own progress bar sits at 88% height — run a live one on top of it */}
      <span className="absolute top-[87.85%] right-[4%] left-[4%] h-[2px] overflow-hidden rounded-full">
        <span className={cn("block h-full w-full bg-white", s.clipBar)} />
      </span>
    </div>
  )
}

function ChatScreen() {
  return (
    <div className="flex h-full flex-col bg-[#f4f0fc] text-[#170b2e]">
      <div className="flex items-center gap-2 border-b border-[#e3dcf0] bg-white px-3 pt-8 pb-2.5">
        <ChevronLeft className="size-4 text-[#5a4f73]" />
        <span className="relative">
          <Avatar name="sophea" size={30} />
          <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white bg-[#26de69]" />
        </span>
        <div className="leading-tight">
          <p className="text-[12px] font-bold">Sophea Chan</p>
          <p className="text-[10px] text-[#15803d]">
            <T en="Active now" km="កំពុងសកម្ម" kmClassName="leading-[1.5]" />
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 px-3 pb-2">
        <p
          lang="km"
          className={cn(
            "max-w-[80%] self-start rounded-[16px] rounded-bl-[6px] bg-white px-3 py-1.5 font-khmer text-[12px] leading-[1.7] shadow-[0_1px_2px_rgb(23_11_46/0.06)]",
            s.bubble1,
          )}
        >
          ញ៉ាំបាយហើយឬនៅ? 😄
        </p>
        <p
          className={cn(
            "max-w-[80%] self-end rounded-[16px] rounded-br-[6px] bg-[#7b2ff2] px-3 py-1.5 text-[12px] leading-snug text-white",
            s.bubble2,
          )}
        >
          Not yet! Banh chok? 🍜
        </p>
        <div className={cn("relative h-[30px] self-start", s.typing)}>
          <span className="flex h-full items-center gap-1 rounded-[16px] bg-white px-3">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 rounded-full bg-[#9e93b8]" />
            ))}
          </span>
        </div>
        <div
          className={cn(
            "-mt-[38px] flex w-[150px] items-center gap-2 self-start rounded-[16px] rounded-bl-[6px] bg-white px-2.5 py-2 shadow-[0_1px_2px_rgb(23_11_46/0.06)]",
            s.bubble3,
          )}
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-[#7b2ff2] text-white">
            <Play className="size-3 fill-current" />
          </span>
          <Wave className="h-4 flex-1" color="bg-[#7b2ff2]" />
          <span className="text-[10px] text-[#6e6388]">0:24</span>
        </div>
      </div>
      <div className="mx-2.5 mb-3 flex h-10 items-center gap-2 rounded-full bg-white px-3 text-[11px] text-[#9e93b8]">
        <T en="Message…" km="សារ…" kmClassName="leading-[1.5]" />
        <Mic className="ml-auto size-4 text-[#7b2ff2]" />
      </div>
    </div>
  )
}

/** Voice-note waveform: static bars and one moving playhead (a single composited animation, not one per bar). */
export function Wave({ className, color = "bg-white" }: { className?: string; color?: string }) {
  const heights = [40, 75, 55, 100, 65, 85, 45, 70, 95, 50, 80, 60]
  return (
    <span className={cn("relative flex items-center gap-[2px] overflow-hidden", className)} aria-hidden="true">
      {heights.map((h, i) => (
        <span key={i} className={cn("w-[3px] rounded-full opacity-60", color)} style={{ height: `${h}%` }} />
      ))}
      <span className={cn("absolute inset-0", s.playhead)}>
        <span className={cn("absolute top-1/2 right-0 size-1.5 -translate-y-1/2 rounded-full", color)} />
      </span>
    </span>
  )
}

function SnehScreen() {
  return (
    <div className="flex h-full flex-col bg-[linear-gradient(170deg,#2a0f4f,#521aa6_45%,#be185d)] px-3 pt-8 pb-3 text-white">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1 text-[13px] font-bold">
          <Heart className="size-3.5 fill-[#ff6b8f] text-[#ff6b8f]" />
          <T en="Sneh" km="ស្នេហ៍" kmClassName="leading-[1.4]" />
        </p>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">18+</span>
      </div>
      <div className="relative mt-2.5 flex-1 overflow-hidden rounded-[20px]">
        <Image src={av("sophea")} alt="" fill sizes="240px" className="object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgb(13_6_32/0.85))] px-3 pt-12 pb-3">
          <p className="text-[18px] font-extrabold">Sophea, 26</p>
          <p className="text-[11px] text-white/80">
            <T en="Architect · 2–5 km away" km="ស្ថាបត្យករ · ចម្ងាយ ២–៥ គ.ម" kmClassName="leading-[1.6]" />
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {[
              ["☕", "Coffee", "កាហ្វេ"],
              ["📷", "Photography", "ការថតរូប"],
            ].map(([e, en, km]) => (
              <span key={en} className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                {e} <T en={en} km={km} kmClassName="leading-[1.5]" />
              </span>
            ))}
          </div>
        </div>
        <div
          className={cn(
            "absolute inset-x-4 top-4 flex items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-bold text-[#be185d] shadow-lg",
            s.matchToast,
          )}
        >
          💜 <T en="It’s a match!" km="ត្រូវគ្នាហើយ!" kmClassName="leading-[1.4]" />
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-5">
        <span className="flex size-11 items-center justify-center rounded-full bg-white/15">
          <X className="size-5" />
        </span>
        <span className="flex size-11 items-center justify-center rounded-full bg-white text-[#f43f6e]">
          <Heart className="size-5 fill-current" />
        </span>
      </div>
    </div>
  )
}

const SCREENS = [
  { key: "feed", en: "Feed", km: "ព័ត៌មាន", Screen: FeedScreen },
  { key: "clips", en: "Clips", km: "ក្លីប", Screen: ClipsScreen },
  { key: "chat", en: "Chats", km: "ការជជែក", Screen: ChatScreen },
  { key: "sneh", en: "Sneh", km: "ស្នេហ៍", Screen: SnehScreen },
] as const

export function Phone({ className }: { className?: string }) {
  return (
    <div className={cn("w-[268px]", className)}>
      {/* tilts toward a fine pointer, with a light spot under it (see <LandingMotion>) */}
      <div
        data-tilt
        className={cn(
          "rounded-[46px] border border-white/15 bg-[#0b0618] p-[9px] shadow-[0_40px_90px_-20px_rgb(0_0_0/0.75)]",
          s.tilt,
        )}
      >
        <div className="relative aspect-[780/1688] overflow-hidden rounded-[37px] bg-[#f4f0fc]">
          {SCREENS.map(({ key, Screen }, i) => (
            <div key={key} className={s.screen} style={css({ "--s": i })} data-first={i === 0 ? "" : undefined}>
              <Screen />
            </div>
          ))}
          <span aria-hidden="true" className={s.glare} />
          {/* camera island */}
          <span className="absolute top-2.5 left-1/2 z-10 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
      {/* which screen is showing (moves on the same clock) */}
      <div className="relative mx-auto mt-4 grid w-[250px] grid-cols-4 rounded-full border border-white/12 bg-white/[0.07] p-1 text-center text-[12px] font-semibold text-white">
        <span className={cn("absolute inset-y-1 left-1 w-[60px] rounded-full bg-white/15", s.tabPill)} />
        {SCREENS.map(({ key, en, km }, i) => (
          <span key={key} className={cn("relative py-1.5", s.tabLabel)} style={css({ "--s": i })}>
            <T en={en} km={km} kmClassName="text-[11px] leading-none" />
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────────── Floating cards ─────────────────────────────── */

export function ReactionBar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-0.5 rounded-full bg-white p-1.5 shadow-[0_16px_40px_-12px_rgb(13_6_32/0.55)]",
        className,
      )}
    >
      {REACTIONS.map((r, i) => (
        <span key={r.emoji} className="flex w-9 justify-center text-[24px] leading-8">
          <span className={s.emoji} style={css({ "--i": i })}>
            {r.emoji}
          </span>
        </span>
      ))}
    </div>
  )
}

function MatchChip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full bg-sunrise px-4 py-2.5 text-label-m whitespace-nowrap text-white shadow-[0_16px_40px_-12px_rgb(244_63_110/0.6)]",
        className,
      )}
    >
      <Heart className="size-4 fill-current" />
      <T en="It’s a match on Sneh" km="ត្រូវគ្នានៅលើស្នេហ៍" kmClassName="leading-[1.4]" />
    </div>
  )
}

function EventChip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex w-[236px] items-center gap-3 rounded-[20px] bg-white p-2.5 text-[#170b2e] shadow-[0_20px_50px_-16px_rgb(13_6_32/0.6)]",
        className,
      )}
    >
      <span className="relative size-14 shrink-0 overflow-hidden rounded-[14px]">
        <Image src={photo("royal-palace")} alt="" fill sizes="56px" className="object-cover" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold tracking-wide text-[#f43f6e] uppercase">
          <T en="This weekend" km="ចុងសប្តាហ៍នេះ" kmClassName="normal-case tracking-normal leading-[1.5]" />
        </p>
        <p className="truncate text-[13px] font-bold">
          <T en="Water Festival Night Market" km="ផ្សាររាត្រីបុណ្យអុំទូក" kmClassName="leading-[1.6]" />
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="flex -space-x-1.5">
            <Avatar name="dara" size={18} className="ring-2 ring-white" />
            <Avatar name="visal" size={18} className="ring-2 ring-white" />
          </span>
          <span className="text-[10px] text-[#5a4f73]">
            <T en="Friends going" km="មិត្តនឹងទៅ" kmClassName="leading-[1.5]" />
          </span>
        </div>
      </div>
    </div>
  )
}

function VoiceChip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex w-[190px] items-center gap-2.5 rounded-[18px] rounded-bl-[6px] bg-[#7b2ff2] px-3 py-2.5 text-white shadow-[0_16px_40px_-12px_rgb(123_47_242/0.7)]",
        className,
      )}
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-[#7b2ff2]">
        <Play className="size-3.5 fill-current" />
      </span>
      <Wave className="h-5 flex-1" />
      <span className="text-[11px] text-white/80">0:24</span>
    </div>
  )
}

function BrowserCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[18px] border border-white/12 bg-[#1b1033] shadow-[0_40px_100px_-24px_rgb(0_0_0/0.7)]",
        className,
      )}
    >
      <div className="flex h-8 items-center gap-1.5 border-b border-white/10 px-3.5">
        <span className="size-2 rounded-full bg-[#ff5f57]" />
        <span className="size-2 rounded-full bg-[#febc2e]" />
        <span className="size-2 rounded-full bg-[#28c840]" />
        <span className="mx-auto flex h-5 items-center gap-1 rounded-full bg-white/10 px-3 text-[10px] text-white/70">
          <Lock className="size-2.5" /> zolie.ditarector.tech
        </span>
      </div>
      <div className="relative aspect-[2160/1280]">
        <Image
          src="/images/landing/home-desktop.webp"
          alt=""
          fill
          // the largest hero image (the LCP candidate on desktop) is the only one preloaded; on phones it is hidden
          // and `sizes` resolves to 1px, so the preload fetches the smallest variant
          preload
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1280px) 520px, (min-width: 768px) 540px, 1px"
          className="object-cover object-top"
        />
      </div>
    </div>
  )
}

/**
 * Hero product preview: a phone cycling through Feed → Clips → Chats → Sneh, the web app behind it, and floating
 * cards around it. Decorative (described for screen readers in one label); the pause button stops the loops.
 */
export function HeroStage() {
  return (
    <div
      role="img"
      aria-label="Zolie on a phone and on the web: the feed, Clips, a chat and Sneh"
      className={cn("relative mx-auto h-[640px] w-full max-w-[640px] md:h-[660px] xl:h-[640px]", s.stageIn)}
    >
      {/* web app behind (tablet and up) */}
      <div
        className={cn("absolute top-[70px] right-0 hidden w-[520px] md:block", s.heroParallax)}
        style={css({ "--to": "-30px" })}
      >
        <BrowserCard className="[transform:perspective(1800px)_rotateY(-16deg)_rotateX(5deg)]" />
      </div>

      {/* phone */}
      {/* (centred with flex, not translate: the parallax animation owns the `translate` property) */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 z-10 flex justify-center md:right-auto md:left-[60px] md:block",
          s.heroParallax,
        )}
        style={css({ "--to": "-70px" })}
      >
        <Phone />
      </div>

      {/* floating cards — each bobs on its own rhythm and scrolls at its own depth */}
      <div
        className={cn("absolute top-[96px] -left-1 z-20 sm:left-0 md:-left-6", s.heroParallax)}
        style={css({ "--to": "-150px" })}
      >
        <div className={s.float} style={css({ "--fdur": "6.5s", "--fy": "-10px" })}>
          <ReactionBar className="origin-left scale-[0.78] sm:scale-90 md:scale-100" />
        </div>
      </div>
      <div
        className={cn(
          "absolute right-0 bottom-[150px] z-20 sm:right-4 md:right-[30px] md:bottom-[210px]",
          s.heroParallax,
        )}
        style={css({ "--to": "-120px" })}
      >
        <div className={s.float} style={css({ "--fdur": "7.5s", "--fdelay": "-2s", "--fy": "-14px" })}>
          <MatchChip />
        </div>
      </div>
      <div
        className={cn("absolute right-[10px] bottom-[40px] z-20 hidden md:block", s.heroParallax)}
        style={css({ "--to": "-170px" })}
      >
        <div className={s.float} style={css({ "--fdur": "8s", "--fdelay": "-4s", "--fy": "-12px" })}>
          <EventChip />
        </div>
      </div>
      <div
        className={cn("absolute bottom-[96px] -left-8 z-20 hidden md:block", s.heroParallax)}
        style={css({ "--to": "-110px" })}
      >
        <div className={s.float} style={css({ "--fdur": "6s", "--fdelay": "-1s", "--fy": "-9px" })}>
          <VoiceChip />
        </div>
      </div>
    </div>
  )
}
