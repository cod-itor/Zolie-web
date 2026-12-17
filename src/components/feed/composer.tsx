"use client"

/**
 * "What’s happening?" composer at the top of the feed (Figma: Composer). Opens the create form in a
 * dialog; the form itself is loaded on demand (it's large and only needed after a click).
 */
import { useState } from "react"
import dynamic from "next/dynamic"
import { AudioLines, ChartColumn, Ellipsis, Image as ImageIcon, Loader2, Palette } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { PostType } from "@/types/api"

const CreatePostForm = dynamic(() => import("./create-post-form").then((m) => m.CreatePostForm), {
  loading: () => (
    <div className="flex h-60 items-center justify-center">
      <Loader2 className="size-6 animate-spin text-faint" />
    </div>
  ),
})

// The input itself starts a text post; quick actions cover the rest (Audio and backgrounds under More)
const QUICK: { type: PostType; label: Copy; icon: typeof ImageIcon; tone: string }[] = [
  { type: "photo", label: { en: "Photo/video", km: "រូបថត/វីដេអូ" }, icon: ImageIcon, tone: "text-mekong" },
  { type: "poll", label: { en: "Poll", km: "ស្ទង់មតិ" }, icon: ChartColumn, tone: "text-sun" },
]

export function Composer() {
  const me = useMaybeMe()
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<PostType>("text")
  const [background, setBackground] = useState<string | undefined>(undefined)
  if (!me) return null
  const start = (next: PostType, bg?: string) => {
    setType(next)
    setBackground(bg)
    setOpen(true)
  }
  const firstName = me.displayName.split(" ")[0]
  return (
    <section
      aria-label={t({ en: "Create a post", km: "បង្កើតការបង្ហោះ" })}
      className="flex flex-col gap-3.5 rounded-[24px] border border-line bg-surface p-4"
    >
      <div className="flex items-center gap-3">
        <UserAvatar src={me.avatarUrl} name={me.displayName} alt="" size={40} />
        <button
          type="button"
          onClick={() => start("text")}
          lang={locale}
          className="flex h-12 min-w-0 flex-1 items-center truncate rounded-full bg-subtle px-[18px] text-left text-body-l text-faint transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus"
        >
          {t({ en: `What’s happening, ${firstName}?`, km: `មានអ្វីថ្មី ${firstName}?` })}
        </button>
      </div>
      <div className="-mx-1 scrollbar-none flex gap-1.5 overflow-x-auto px-1">
        {QUICK.map((q) => (
          <button
            key={q.type}
            type="button"
            onClick={() => start(q.type)}
            lang={locale}
            className="flex h-9 shrink-0 press items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
          >
            <q.icon className={`size-5 ${q.tone}`} strokeWidth={1.8} />
            {t(q.label)}
          </button>
        ))}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              lang={locale}
              className="flex h-9 shrink-0 press items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <Ellipsis className="size-5" strokeWidth={1.8} />
              {t({ en: "More", km: "ច្រើនទៀត" })}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" lang={locale}>
            <DropdownMenuItem onSelect={() => start("audio")}>
              <AudioLines className="text-brand-text" /> {t({ en: "Audio", km: "សំឡេង" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => start("text", "sunrise")}>
              <Palette className="text-pink" /> {t({ en: "Text on a background", km: "អត្ថបទលើផ្ទៃខាងក្រោយ" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg" className="gap-0">
          <DialogHeader className="pb-3">
            <DialogTitle lang={locale}>{t({ en: "New post", km: "ការបង្ហោះថ្មី" })}</DialogTitle>
            <DialogDescription className="sr-only">
              {t({
                en: "Share a photo, carousel, video, poll, audio or text post",
                km: "ចែករំលែករូបថត វីដេអូ ការស្ទង់មតិ សំឡេង ឬអត្ថបទ",
              })}
            </DialogDescription>
          </DialogHeader>
          {open && (
            <CreatePostForm
              key={`${type}-${background ?? ""}`}
              initialType={type}
              initialBackground={background}
              onDone={() => setOpen(false)}
              className="pt-2"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
