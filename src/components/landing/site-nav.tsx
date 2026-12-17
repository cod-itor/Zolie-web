"use client"

import Link from "next/link"
import { ArrowRight, Menu } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

import { LangSwitch, useCopy } from "./lang"

const LINKS = [
  { label: "Feed", href: "#features" },
  { label: "Clips", href: "#features" },
  { label: "Stories", href: "#features" },
  { label: "Events", href: "#features" },
  { label: "Sneh", href: "#sneh" },
  { label: "Safety", href: "#safety" },
]

export function AnnouncementBar() {
  return (
    <Link
      href="/sneh"
      className="flex h-[38px] items-center justify-center gap-2 bg-[linear-gradient(90deg,#f5a524,#f43f6e_45%,#7b2ff2)] px-4 text-label-m text-white outline-none focus-visible:underline"
    >
      <span className="truncate">New: Sneh is live — 18+ dating, kept separate from your feed</span>
      <ArrowRight className="size-4 shrink-0" />
    </Link>
  )
}

export function SiteNav() {
  const t = useCopy()
  return (
    <header className="relative z-10 mx-auto flex h-[84px] max-w-[1280px] items-center gap-6 px-5 md:px-10 xl:px-0">
      <Logo href="/" wordmarkClassName="text-white" />
      <nav aria-label="Main" className="mx-auto hidden items-center gap-1 lg:flex">
        {LINKS.map((l) => (
          <a
            key={l.label}
            href={l.href}
            className="rounded-full px-3.5 py-2 text-title-s font-medium text-white/80 transition-colors outline-none hover:text-white focus-visible:shadow-focus"
          >
            {l.label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:gap-4">
        <LangSwitch className="hidden sm:flex" />
        <Link
          href="/login"
          className="hidden rounded-full px-3 py-2 text-title-s text-white outline-none hover:underline focus-visible:shadow-focus sm:block"
        >
          {t.login}
        </Link>
        <Button asChild className="shadow-brand">
          <Link href="/signup">{t.signup}</Link>
        </Button>
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              className="flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md outline-none focus-visible:shadow-focus lg:hidden"
            >
              <Menu className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] border-white/10 bg-ink text-white">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
            <nav aria-label="Mobile" className="mt-14 flex flex-col gap-1 px-4">
              {LINKS.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  className="rounded-[14px] px-4 py-3 text-title-m text-white/85 hover:bg-white/10"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-6 flex flex-col gap-3 px-8">
              <LangSwitch className="self-start" />
              <Button variant="glass" size="lg" asChild>
                <Link href="/login">{t.login}</Link>
              </Button>
              <Button size="lg" asChild>
                <Link href="/signup">{t.signup}</Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
