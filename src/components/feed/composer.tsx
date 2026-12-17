"use client"

import { useState } from "react"
import { AudioLines, ChartColumn, Image as ImageIcon, SquarePlay, Type } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { me } from "@/mocks/users"
import type { PostType } from "@/types/api"

import { CreatePostForm } from "./create-post-form"

const QUICK: { type: PostType; label: string; icon: typeof Type; tone: string }[] = [
  { type: "PHOTO", label: "Photo", icon: ImageIcon, tone: "text-mekong" },
  { type: "VIDEO", label: "Clip", icon: SquarePlay, tone: "text-pink" },
  { type: "POLL", label: "Poll", icon: ChartColumn, tone: "text-sun" },
  { type: "AUDIO", label: "Audio", icon: AudioLines, tone: "text-brand-text" },
  { type: "TEXT", label: "Text", icon: Type, tone: "text-foreground" },
]

/** "What’s happening?" composer at the top of the feed (Figma: Composer). */
export function Composer() {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<PostType>("TEXT")
  const start = (t: PostType) => {
    setType(t)
    setOpen(true)
  }
  const firstName = me.displayName.split(" ")[0]
  return (
    <section
      aria-label="Create a post"
      className="flex flex-col gap-3.5 rounded-[24px] border border-line bg-surface p-4"
    >
      <div className="flex items-center gap-3">
        <UserAvatar src={me.avatarUrl} alt="" size={40} />
        <button
          type="button"
          onClick={() => start("TEXT")}
          className="flex h-12 flex-1 items-center rounded-full bg-subtle px-[18px] text-left text-body-l text-faint transition-colors outline-none hover:bg-pressed focus-visible:shadow-focus"
        >
          What’s happening, {firstName}?
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="-mx-1 scrollbar-none flex flex-1 gap-1.5 overflow-x-auto px-1">
          {QUICK.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => start(q.type)}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <q.icon className={`size-5 ${q.tone}`} strokeWidth={1.8} />
              {q.label}
            </button>
          ))}
        </div>
        <Button size="sm" variant="secondary" disabled className="hidden sm:inline-flex">
          Post
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[640px]">
          <div className="sticky top-0 z-10 border-b border-line bg-popover px-6 py-5">
            <DialogTitle className="text-title-l">New post</DialogTitle>
            <DialogDescription className="sr-only">
              Share a photo, carousel, clip, poll, audio or text post
            </DialogDescription>
          </div>
          <CreatePostForm key={type} initialType={type} onDone={() => setOpen(false)} className="p-6" />
        </DialogContent>
      </Dialog>
    </section>
  )
}
