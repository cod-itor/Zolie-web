"use client"

import { useCallback, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eye,
  MapPin,
  Pause,
  Play,
  Send,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { LogoMark } from "@/components/brand/logo"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { storyViewers } from "@/mocks/social"
import type { StoryResponse } from "@/types/api"

import { StorySticker } from "./story-sticker"

const DURATION = 6000
const LOCATIONS: Record<string, string> = { "visal.rides": "Kampot", "dara.pp": "Siem Reap", "malis.m": "Koh Rong" }

/** Full-screen story viewer (Figma: Story viewer · Desktop / Mobile). */
export function StoryViewer({ stories, startIndex }: { stories: StoryResponse[]; startIndex: number }) {
  const router = useRouter()
  const [s, setS] = useState(startIndex)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(true)
  const [reply, setReply] = useState("")
  const story = stories[s]
  const item = story.items[i]
  const isMe = story.author.id === "u_sreypich"

  const close = useCallback(() => router.push("/home"), [router])
  const next = useCallback(() => {
    if (i < story.items.length - 1) setI(i + 1)
    else if (s < stories.length - 1) {
      setS(s + 1)
      setI(0)
    } else close()
  }, [i, s, story.items.length, stories.length, close])
  const prev = useCallback(() => {
    if (i > 0) setI(i - 1)
    else if (s > 0) {
      setS(s - 1)
      setI(stories[s - 1].items.length - 1)
    }
  }, [i, s, stories])

  useEffect(() => {
    if (paused) return
    const t = setTimeout(next, DURATION)
    return () => clearTimeout(t)
  }, [paused, next, s, i])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea")) return
      if (e.key === "ArrowRight") next()
      if (e.key === "ArrowLeft") prev()
      if (e.key === "Escape") close()
      if (e.key === " ") {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [next, prev, close])

  const side = (d: -1 | 1) => {
    const other = stories[s + d]
    if (!other) return <div className="hidden w-[220px] lg:block" />
    return (
      <button
        type="button"
        onClick={() => (setS(s + d), setI(0))}
        className="relative hidden aspect-[220/392] w-[220px] overflow-hidden rounded-[20px] opacity-60 transition-opacity outline-none hover:opacity-90 focus-visible:shadow-focus lg:block"
        aria-label={`${d < 0 ? "Previous" : "Next"}: ${other.author.username}’s story`}
      >
        <Image src={other.items[0].mediaUrl} alt="" fill sizes="220px" className="object-cover" />
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/35 text-white">
          <UserAvatar src={other.author.avatarUrl} alt="" size={56} ring={other.seen ? "seen" : "story"} />
          <span className="text-label-m">{other.author.username}</span>
          <span className="text-caption text-white/70">
            <RelativeTime iso={other.items[0].createdAt} />
          </span>
        </span>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink text-white">
      <Link href="/home" className="absolute top-6 left-8 hidden items-center gap-2.5 md:flex" aria-label="Zolie home">
        <LogoMark className="size-9" />
        <span className="text-[28px] leading-9 font-bold tracking-[-0.04em]">zolie</span>
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label="Close stories"
        className="absolute top-5 right-6 z-20 hidden size-11 items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus md:flex"
      >
        <X className="size-6" />
      </button>

      <div className="flex items-center gap-10">
        {side(-1)}
        <button
          type="button"
          onClick={prev}
          disabled={s === 0 && i === 0}
          aria-label="Previous"
          className="hidden size-11 items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-30 md:flex"
        >
          <ChevronLeft className="size-6" />
        </button>

        <section
          aria-roledescription="story"
          aria-label={`${story.author.username}’s story, ${i + 1} of ${story.items.length}`}
          className="relative h-dvh w-screen overflow-hidden bg-black md:aspect-[450/800] md:h-[min(800px,calc(100dvh-80px))] md:w-auto md:rounded-[28px]"
          onPointerDown={(e) => e.pointerType === "touch" && setPaused(true)}
          onPointerUp={(e) => e.pointerType === "touch" && setPaused(false)}
        >
          <Image
            key={item.id}
            src={item.mediaUrl}
            alt={item.caption ?? `${story.author.displayName}’s story`}
            fill
            priority
            sizes="(min-width: 768px) 450px, 100vw"
            className="object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,rgba(0,0,0,0.45),transparent)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(0deg,rgba(0,0,0,0.5),transparent)]" />

          {/* tap zones on phones */}
          <button
            type="button"
            aria-label="Previous"
            onClick={prev}
            className="absolute inset-y-24 left-0 w-1/3 md:hidden"
          />
          <button
            type="button"
            aria-label="Next"
            onClick={next}
            className="absolute inset-y-24 right-0 w-1/3 md:hidden"
          />

          {/* progress */}
          <div className="absolute inset-x-3 top-3 flex gap-1" aria-hidden="true">
            {story.items.map((it, k) => (
              <span key={it.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
                <span
                  key={`${s}-${i}-${k}`}
                  className={cn(
                    "block h-full origin-left rounded-full bg-white",
                    k < i ? "scale-x-100" : k === i ? "animate-progress" : "scale-x-0",
                  )}
                  style={
                    k === i
                      ? { animationDuration: `${DURATION}ms`, animationPlayState: paused ? "paused" : "running" }
                      : undefined
                  }
                />
              </span>
            ))}
          </div>

          {/* header */}
          <header className="absolute inset-x-3 top-7 flex items-center gap-2.5">
            <Link href={`/u/${story.author.username}`} className="flex min-w-0 items-center gap-2.5">
              <UserAvatar
                src={story.author.avatarUrl}
                alt=""
                size={36}
                ring={story.closeFriends ? "close-friends" : "none"}
              />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-label-m">
                  {story.author.username}
                  <span className="text-caption text-white/75">
                    <RelativeTime iso={item.createdAt} />
                  </span>
                  {story.closeFriends && (
                    <span className="flex items-center gap-0.5 rounded-full bg-[#22c55e] px-1.5 text-[10px] font-bold">
                      <Star className="size-2.5 fill-current" /> Close friends
                    </span>
                  )}
                </span>
                {LOCATIONS[story.author.username] && (
                  <span className="flex items-center gap-1 text-caption text-white/80">
                    <MapPin className="size-3" /> {LOCATIONS[story.author.username]}
                  </span>
                )}
              </span>
            </Link>
            <div className="ml-auto flex items-center">
              <IconBtn label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)}>
                {paused ? <Play className="size-5 fill-current" /> : <Pause className="size-5 fill-current" />}
              </IconBtn>
              <IconBtn label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)}>
                {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
              </IconBtn>
              <IconBtn label="More options" onClick={() => toast("Report, mute or copy link")}>
                <Ellipsis className="size-5" />
              </IconBtn>
              <IconBtn label="Close" onClick={close} className="md:hidden">
                <X className="size-6" />
              </IconBtn>
            </div>
          </header>

          {item.sticker && (
            <div
              className="absolute inset-x-0 top-[38%] flex justify-center"
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
            >
              <StorySticker sticker={item.sticker} />
            </div>
          )}
          {item.caption && !item.sticker && (
            <p className="absolute inset-x-6 top-1/3 text-center text-h3 drop-shadow-lg">{item.caption}</p>
          )}

          {/* footer */}
          <footer className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] flex items-center gap-2">
            {isMe ? (
              <Sheet onOpenChange={(o) => setPaused(o)}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    className="flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-label-m backdrop-blur-md"
                  >
                    <Eye className="size-5" /> {item.viewCount ?? 0} viewers
                  </button>
                </SheetTrigger>
                <SheetContent side="bottom" className="mx-auto max-w-[480px] rounded-t-[28px] p-0">
                  <SheetTitle className="px-6 pt-6 text-title-l">Viewers · {item.viewCount}</SheetTitle>
                  <SheetDescription className="px-6 text-body-s text-muted-foreground">
                    Only you can see who viewed your story.
                  </SheetDescription>
                  <ul className="flex flex-col gap-1 p-4">
                    {storyViewers.map((v) => (
                      <li key={v.user.id} className="flex items-center gap-3 rounded-[14px] p-2 hover:bg-subtle">
                        <UserAvatar src={v.user.avatarUrl} alt="" size={44} />
                        <span className="flex-1">
                          <span className="block text-title-s">{v.user.displayName}</span>
                          <span className="block text-caption text-faint">{v.ago} ago</span>
                        </span>
                        {v.reaction && <span className="text-[22px]">{v.reaction}</span>}
                      </li>
                    ))}
                  </ul>
                </SheetContent>
              </Sheet>
            ) : (
              <form
                className="flex flex-1 items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!reply.trim()) return
                  toast.success(`Reply sent to ${story.author.username}`)
                  setReply("")
                }}
              >
                <label className="sr-only" htmlFor="story-reply">
                  Reply to {story.author.username}
                </label>
                <input
                  id="story-reply"
                  value={reply}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Reply to ${story.author.username}…`}
                  className="h-11 min-w-0 flex-1 rounded-full border border-white/50 bg-transparent px-4 text-body-m text-white outline-none placeholder:text-white/70 focus-visible:border-white"
                />
                {["😂", "😍", "🔥"].map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-label={`React ${e}`}
                    onClick={() => toast(`You reacted ${e}`)}
                    className="text-[22px] transition-transform hover:scale-125"
                  >
                    {e}
                  </button>
                ))}
                <button
                  type="submit"
                  aria-label="Send reply"
                  className="flex size-10 items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus"
                >
                  <Send className="size-5" />
                </button>
              </form>
            )}
          </footer>
        </section>

        <button
          type="button"
          onClick={next}
          aria-label="Next"
          className="hidden size-11 items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus md:flex"
        >
          <ChevronRight className="size-6" />
        </button>
        {side(1)}
      </div>
    </div>
  )
}

function IconBtn({
  children,
  label,
  onClick,
  className,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full outline-none hover:bg-white/15 focus-visible:shadow-focus",
        className,
      )}
    >
      {children}
    </button>
  )
}
