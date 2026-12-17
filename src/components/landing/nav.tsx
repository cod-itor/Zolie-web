"use client"

import Link from "next/link"
import { ArrowRight, Menu } from "lucide-react"
import { cn } from "@/lib/utils"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

import s from "./landing.module.css"
import { LangSwitch } from "./language"
import { T } from "./t"

const LINKS = [
  { en: "Feed", km: "ព័ត៌មាន", href: "#feed" },
  { en: "Clips", km: "ក្លីប", href: "#clips" },
  { en: "Chats", km: "ការជជែក", href: "#chats" },
  { en: "Events", km: "ព្រឹត្តិការណ៍", href: "#events" },
  { en: "Sneh", km: "ស្នេហ៍", href: "#sneh" },
  { en: "Safety", km: "សុវត្ថិភាព", href: "#safety" },
]

export function AnnouncementBar() {
  return (
    <Link
      href="#sneh"
      className={cn(
        "relative z-50 flex h-[38px] items-center justify-center gap-2 bg-sunrise px-4 text-label-m text-white outline-none focus-visible:underline",
        s.nudge,
      )}
    >
      <span className="hidden truncate sm:inline">
        <T
          en="New: Sneh — 18+ dating, kept separate from your main profile"
          km="ថ្មី៖ ស្នេហ៍ — ការណាត់ជួបសម្រាប់អាយុ ១៨+ ដាច់ដោយឡែកពីប្រវត្តិរូបរបស់អ្នក"
          kmClassName="text-[13px] leading-none"
        />
      </span>
      <span className="truncate sm:hidden">
        <T
          en="New: Sneh — 18+ dating, kept separate"
          km="ថ្មី៖ ស្នេហ៍ — ការណាត់ជួប ១៨+"
          kmClassName="text-[13px] leading-none"
        />
      </span>
      <ArrowRight className="size-4 shrink-0" />
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 text-white">
      {/* Solid background fades in once the page scrolls (opacity only, no backdrop blur to repaint) */}
      <div aria-hidden="true" className={cn("absolute inset-0 border-b border-white/10 bg-ink/92", s.navBg)} />
      <div className="relative mx-auto flex h-[72px] max-w-[1240px] items-center gap-4 px-4 md:px-8 xl:px-5">
        <Logo href="/" wordmarkClassName="text-white" />
        <nav aria-label="Main" className="mx-auto hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-full px-3.5 py-2 text-title-s font-medium text-white/80 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:shadow-focus"
            >
              <T en={l.en} km={l.km} kmClassName="text-[14px] leading-none" />
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:gap-3">
          <LangSwitch className="hidden sm:grid" />
          <Link
            href="/login"
            className="hidden rounded-full px-3 py-2 text-title-s text-white outline-none hover:bg-white/10 focus-visible:shadow-focus sm:block"
          >
            <T en="Log in" km="ចូល" kmClassName="leading-none" />
          </Link>
          <Button asChild variant="white" className={cn("h-11 sm:h-10", s.shine)}>
            <Link href="/signup">
              <T en="Sign up" km="ចុះឈ្មោះ" kmClassName="leading-none" />
            </Link>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white outline-none hover:bg-white/15 focus-visible:shadow-focus lg:hidden"
              >
                <Menu className="size-5" />
                <span className="sr-only">
                  <T en="Open menu" km="បើកម៉ឺនុយ" />
                </span>
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] border-white/10 bg-ink text-white">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <nav aria-label="Mobile" className="mt-14 flex flex-col gap-1 px-4">
                {LINKS.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    className="rounded-[14px] px-4 py-3 text-title-m text-white/85 outline-none hover:bg-white/10 focus-visible:shadow-focus"
                  >
                    <T en={l.en} km={l.km} />
                  </a>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-3 px-8">
                <LangSwitch className="self-start" />
                <Button variant="glass" size="lg" asChild>
                  <Link href="/login">
                    <T en="Log in" km="ចូល" />
                  </Link>
                </Button>
                <Button size="lg" asChild>
                  <Link href="/signup">
                    <T en="Sign up" km="ចុះឈ្មោះ" />
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
