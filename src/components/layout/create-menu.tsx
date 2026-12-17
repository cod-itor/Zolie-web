"use client"

import Link from "next/link"
import { Calendar, ChevronRight, Image as ImageIcon, SquarePlay, Star } from "lucide-react"
import { cn } from "@/lib/utils"

import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

const OPTIONS = [
  {
    href: "/create",
    label: "Post",
    desc: "Photo, carousel, poll, audio or text",
    icon: ImageIcon,
    tone: "bg-mekong-soft text-mekong",
  },
  {
    href: "/clips/upload",
    label: "Clip",
    desc: "Vertical video up to 90 seconds",
    icon: SquarePlay,
    tone: "bg-pink-soft text-pink",
  },
  {
    href: "/stories/create",
    label: "Story",
    desc: "Disappears after 24 hours",
    icon: Star,
    tone: "bg-sun-soft text-sun",
  },
  {
    href: "/events/new",
    label: "Event",
    desc: "Host something and collect RSVPs",
    icon: Calendar,
    tone: "bg-brand-soft text-brand-text",
  },
]

/** The "Create" chooser (Figma: Create menu). Wraps whatever trigger you pass. */
export function CreateMenu({ children }: { children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-[400px] gap-3 p-3 pt-6 sm:max-w-[400px]">
        <DialogTitle className="px-3 text-title-l">Create</DialogTitle>
        <DialogDescription className="sr-only">Choose what you want to share</DialogDescription>
        <ul className="flex flex-col gap-1">
          {OPTIONS.map((o) => (
            <li key={o.href}>
              <Link
                href={o.href}
                className="group flex items-center gap-3.5 rounded-[18px] p-3 transition-colors outline-none hover:bg-subtle focus-visible:bg-subtle focus-visible:shadow-focus"
              >
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-[14px] [&_svg]:size-6",
                    o.tone,
                  )}
                >
                  <o.icon strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-title-m text-foreground">{o.label}</span>
                  <span className="block text-body-s text-muted-foreground">{o.desc}</span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
