"use client"

/**
 * "What’s happening?" composer at the top of the feed (Figma: Composer). Opens the create form in a
 * dialog; the form itself is loaded on demand (it's large and only needed after a click).
 */
import { useState } from "react"
import dynamic from "next/dynamic"
import { AudioLines, ChartColumn, Image as ImageIcon, Loader2, SquarePlay, Type } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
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

const QUICK: { type: PostType; label: Copy; icon: typeof Type; tone: string }[] = [
  { type: "photo", label: { en: "Photo", km: "រូបថត" }, icon: ImageIcon, tone: "text-mekong" },
  { type: "video", label: { en: "Video", km: "វីដេអូ" }, icon: SquarePlay, tone: "text-pink" },
  { type: "poll", label: { en: "Poll", km: "ស្ទង់មតិ" }, icon: ChartColumn, tone: "text-sun" },
  { type: "audio", label: { en: "Audio", km: "សំឡេង" }, icon: AudioLines, tone: "text-brand-text" },
  { type: "text", label: { en: "Text", km: "អត្ថបទ" }, icon: Type, tone: "text-foreground" },
]

export function Composer() {
  const me = useMaybeMe()
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<PostType>("text")
  if (!me) return null
  const start = (next: PostType) => {
    setType(next)
    setOpen(true)
  }
  const firstName = me.displayName.split(" ")[0]
  return (
    <section
      aria-label={t({ en: "Create a post", km: "បង្កើតការបង្ហោះ" })}
      className="flex flex-col gap-3.5 rounded-[24px] border border-line bg-surface p-4"
    >
      <div className="flex items-center gap-3">
        <UserAvatar src={me.avatarUrl} alt="" size={40} />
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
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[640px]">
          <div className="sticky top-0 z-10 border-b border-line bg-popover px-6 py-5">
            <DialogTitle lang={locale} className="text-title-l">
              {t({ en: "New post", km: "ការបង្ហោះថ្មី" })}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t({
                en: "Share a photo, carousel, video, poll, audio or text post",
                km: "ចែករំលែករូបថត វីដេអូ ការស្ទង់មតិ សំឡេង ឬអត្ថបទ",
              })}
            </DialogDescription>
          </div>
          {open && <CreatePostForm key={type} initialType={type} onDone={() => setOpen(false)} className="p-6" />}
        </DialogContent>
      </Dialog>
    </section>
  )
}
