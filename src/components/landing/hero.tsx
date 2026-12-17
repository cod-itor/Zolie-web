"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Lock, Play, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

import { lotusPattern } from "@/components/brand/lotus"
import { AvatarStack } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { REACTIONS } from "@/lib/reactions"
import { av, photo } from "./assets"

import { AnnouncementBar, SiteNav } from "./site-nav"
import { useCopy, useLang } from "./lang"

export function Glow({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("pointer-events-none absolute rounded-full blur-[120px]", className)} />
}

export function Hero() {
  const t = useCopy()
  const { lang } = useLang()
  const km = lang === "km"
  return (
    <section className="relative isolate overflow-hidden bg-ink text-white">
      <AnnouncementBar />
      {/* atmosphere */}
      <Glow className="-top-[120px] -left-[200px] size-[900px] bg-[#7c3aed]/55" />
      <Glow className="top-[80px] -right-[120px] size-[700px] bg-[#f43f6e]/30" />
      <Glow className="top-[520px] left-1/2 size-[600px] -translate-x-1/2 bg-[#f5a524]/25" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[1100px]"
        style={{ backgroundImage: lotusPattern("#ffffff", 0.07) }}
      />

      <SiteNav />

      <div className="relative mx-auto flex max-w-[980px] flex-col items-center px-5 pt-10 text-center md:pt-16">
        <Link
          href="#made-in-cambodia"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pr-3 pl-1 text-label-m text-white/90 backdrop-blur-md outline-none hover:bg-white/15 focus-visible:shadow-focus"
        >
          <span
            lang="km"
            className="flex h-[26px] items-center rounded-full bg-gold px-2 font-khmer text-[12px] leading-none font-semibold text-ink"
          >
            ថ្មី
          </span>
          <span lang={km ? "km" : undefined} className={cn(km && "font-khmer")}>
            <span className="hidden sm:inline">{t.pill}</span>
            <span className="sm:hidden">{t.pillShort}</span>
          </span>
          <ArrowRight className="size-3.5" />
        </Link>

        <p
          lang="km"
          className="mt-6 text-gold font-display-km text-[52px] leading-[1.45] md:text-[72px] xl:text-[92px]"
        >
          សួស្តី កម្ពុជា
        </p>
        <h1
          lang={km ? "km" : undefined}
          className={cn(
            "mt-1 text-balance",
            km
              ? "font-khmer text-[32px] leading-[1.6] font-bold md:text-[44px]"
              : "text-[36px]/[44px] font-extrabold tracking-[-0.02em] md:text-display-l xl:text-display-xl",
          )}
        >
          {t.headline}
        </h1>
        <p
          lang={km ? "km" : undefined}
          className={cn("mt-5 max-w-[640px] text-white/75", km ? "font-khmer text-km-body" : "text-body-l")}
        >
          {t.sub}
        </p>
        <div className="mt-7 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button size="lg" asChild className="shadow-brand">
            <Link href="/signup" lang={km ? "km" : undefined}>
              {t.cta} <ArrowRight />
            </Link>
          </Button>
          <Button size="lg" variant="glass" asChild>
            <Link href="/guest">
              <Play className="fill-current" /> {t.guest}
            </Link>
          </Button>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <AvatarStack
            srcs={[av("sophea"), av("dara"), av("malis"), av("visal"), av("bopha")].slice(0, 5)}
            size={36}
            className="[&>span]:border-ink"
          />
          <p className="text-left">
            <span className="block text-label-m text-white" lang={km ? "km" : undefined}>
              {t.proof}
            </span>
            <span className="block text-caption text-white/60">{t.proofSub}</span>
          </p>
        </div>
      </div>

      <ProductShot />
    </section>
  )
}

function ProductShot() {
  return (
    <div className="relative mx-auto mt-14 max-w-[1180px] px-5 md:px-10 xl:px-0">
      {/* Angkor horizon fading into the page */}
      <div aria-hidden="true" className="absolute inset-x-[-80px] bottom-0 -z-10 h-[420px]">
        <Image src={photo("angkor-sunset")} alt="" fill sizes="100vw" className="object-cover opacity-50" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#0d0620_0%,rgba(13,6,32,0.2)_45%,#0d0620_100%)]" />
      </div>

      <div className="relative pb-0 md:pr-[140px] xl:pr-[140px]">
        {/* Browser window (tablet + desktop) */}
        <div className="hidden overflow-hidden rounded-t-[20px] border border-white/10 bg-[#1b1033] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.6)] md:block">
          <div className="flex h-9 items-center gap-2 border-b border-white/10 px-4">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
            <span className="mx-auto flex h-6 items-center gap-1.5 rounded-full bg-white/10 px-3 text-caption text-white/70">
              <Lock className="size-3" /> zolie.app/home
            </span>
          </div>
          <div className="relative aspect-[1040/616] bg-canvas">
            <Image
              src="/images/landing/home-desktop.webp"
              alt="The Zolie home feed with stories, suggested people and trending hashtags"
              fill
              preload
              loading="eager"
              sizes="(min-width: 1280px) 1040px, 90vw"
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* Phone */}
        <div className="relative mx-auto w-[250px] md:absolute md:top-[110px] md:right-0 md:w-[220px] xl:w-[280px]">
          <div className="rounded-[44px] border border-white/15 bg-[#0b0618] p-[10px] shadow-[0_30px_80px_-10px_rgba(0,0,0,0.7)]">
            <div className="relative aspect-[264/571] overflow-hidden rounded-[34px] bg-black">
              <Image
                src="/images/landing/clips-phone.webp"
                alt="Watching a clip of Kbal Chhay waterfall on a phone"
                fill
                sizes="280px"
                className="object-cover object-top"
              />
            </div>
          </div>
        </div>

        {/* Floating chips */}
        <div className="absolute top-[260px] -left-6 hidden items-center gap-2 rounded-full bg-[linear-gradient(90deg,#f5a524,#f43f6e_55%,#7b2ff2)] px-4 py-2.5 text-label-m text-white shadow-lg md:flex xl:top-[460px]">
          <Sparkles className="size-4" /> It’s a match on Sneh
        </div>
        <div
          aria-hidden="true"
          className="absolute top-[340px] left-[60px] hidden items-center gap-0.5 rounded-full border border-line bg-white p-1.5 shadow-lg md:flex xl:top-[540px]"
        >
          {REACTIONS.map((r) => (
            <span key={r.emoji} className="flex w-11 justify-center text-[28px] leading-9">
              {r.emoji}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
