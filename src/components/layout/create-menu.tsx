"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Calendar, ChevronRight, Image as ImageIcon, SquarePlay, Star } from "lucide-react"
import { cn } from "@/lib/utils"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useLocale } from "@/lib/i18n/locale"

const OPTIONS = [
  {
    href: "/create",
    label: { en: "Post", km: "ការបង្ហោះ" },
    desc: { en: "Photo, carousel, poll, audio or text", km: "រូបថត ការស្ទង់មតិ សំឡេង ឬអត្ថបទ" },
    icon: ImageIcon,
    tone: "bg-mekong-soft text-mekong",
  },
  {
    href: "/clips/upload",
    label: { en: "Clip", km: "ក្លីប" },
    desc: { en: "Vertical video up to 90 seconds", km: "វីដេអូបញ្ឈររហូតដល់ ៩០ វិនាទី" },
    icon: SquarePlay,
    tone: "bg-pink-soft text-pink",
  },
  {
    href: "/stories/create",
    label: { en: "Story", km: "រឿង" },
    desc: { en: "Disappears after 24 hours", km: "បាត់ទៅវិញក្រោយ ២៤ ម៉ោង" },
    icon: Star,
    tone: "bg-sun-soft text-sun",
  },
  {
    href: "/events/new",
    label: { en: "Host an event", km: "រៀបចំព្រឹត្តិការណ៍" },
    desc: { en: "Host something and collect RSVPs", km: "រៀបចំកម្មវិធី ហើយទទួលការឆ្លើយតប" },
    icon: Calendar,
    tone: "bg-brand-soft text-brand-text",
  },
]

/** The "Create" chooser (Figma: Create menu). Wraps whatever trigger you pass. */
export function CreateMenu({ children }: { children: React.ReactNode }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  // The four destinations are prefetched once the sheet has finished sliding in, not in the open
  // animation's frames (Link's own viewport prefetch would start four route fetches right at mount).
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => OPTIONS.forEach((o) => router.prefetch(o.href)), 360)
    return () => window.clearTimeout(id)
  }, [open, router])
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent size="sm" lang={locale} className="gap-2">
        <DialogHeader>
          <DialogTitle>{t({ en: "Create", km: "បង្កើត" })}</DialogTitle>
          <DialogDescription>{t({ en: "What do you want to share?", km: "តើអ្នកចង់ចែករំលែកអ្វី?" })}</DialogDescription>
        </DialogHeader>
        <ul className="-mx-3 flex flex-col gap-1">
          {OPTIONS.map((o) => (
            <li key={o.href}>
              <Link
                href={o.href}
                prefetch={false}
                onClick={() => setOpen(false)}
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
                  <span className="block text-title-m text-foreground">{t(o.label)}</span>
                  <span className="block text-body-s text-muted-foreground">{t(o.desc)}</span>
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
