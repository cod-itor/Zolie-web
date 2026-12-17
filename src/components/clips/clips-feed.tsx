"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Music,
  Play,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react"
import { toast } from "sonner"

import { CommentComposer, CommentItem } from "@/components/feed/comments"
import { ShareDialog } from "@/components/feed/share-dialog"
import { FollowButton } from "@/components/profile/follow-button"
import { PanelHeader } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { compactNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { CommentResponse, ReelResponse } from "@/types/api"

const TABS = ["For you", "Following", "Nearby"] as const

/**
 * Clips player (Figma: Clips · Desktop / Mobile).
 * Desktop: one clip at a time with ↑/↓ buttons, keyboard and wheel; info panel on the right.
 * Phones: full-screen vertical snap scrolling.
 */
export function ClipsFeed({
  reels,
  comments,
  more,
}: {
  reels: ReelResponse[]
  comments: CommentResponse[]
  more: string[]
}) {
  const [index, setIndex] = useState(0)
  const [tab, setTab] = useState<(typeof TABS)[number]>("For you")
  const lock = useRef(false)
  const reel = reels[index]

  const go = useCallback(
    (d: number) => {
      setIndex((i) => Math.min(reels.length - 1, Math.max(0, i + d)))
    },
    [reels.length],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest("input,textarea,[contenteditable]")) return
      const dir = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0
      if (!dir) return
      e.preventDefault()
      go(dir)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go])

  return (
    <>
      {/* Phones: snap scroll */}
      <div className="fixed inset-0 z-0 snap-y snap-mandatory overflow-y-auto bg-black md:hidden" aria-label="Clips">
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-center gap-5 pt-[max(14px,env(safe-area-inset-top))]">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={cn("pointer-events-auto text-title-m drop-shadow", tab === t ? "text-white" : "text-white/65")}
            >
              {t}
            </button>
          ))}
        </div>
        {reels.map((r) => (
          <section key={r.id} className="relative h-dvh snap-start">
            <ClipStage reel={r} />
          </section>
        ))}
      </div>

      {/* Tablet + desktop */}
      <div className="mx-auto hidden max-w-[1176px] gap-10 px-6 pt-7 pb-10 md:flex xl:px-10">
        <div className="flex flex-col items-center xl:ml-20">
          <div role="tablist" aria-label="Clips feed" className="mb-4 flex gap-1.5 self-start">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "h-9 rounded-full px-4 text-label-m outline-none focus-visible:shadow-focus",
                  tab === t
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-subtle hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-5">
            <div
              className="relative aspect-[470/836] h-[min(836px,calc(100dvh-140px))] overflow-hidden rounded-[28px] bg-black shadow-lg"
              onWheel={(e) => {
                if (lock.current || Math.abs(e.deltaY) < 30) return
                lock.current = true
                go(e.deltaY > 0 ? 1 : -1)
                setTimeout(() => (lock.current = false), 600)
              }}
            >
              <ClipStage key={reel.id} reel={reel} />
            </div>
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                size="icon-lg"
                aria-label="Previous clip"
                disabled={index === 0}
                onClick={() => go(-1)}
                className="border-0 bg-subtle"
              >
                <ChevronUp />
              </Button>
              <Button
                variant="outline"
                size="icon-lg"
                aria-label="Next clip"
                disabled={index === reels.length - 1}
                onClick={() => go(1)}
                className="border-0 bg-subtle"
              >
                <ChevronDown />
              </Button>
            </div>
          </div>
          <p className="mt-3 self-start text-caption text-faint">↑ ↓ or scroll to swipe</p>
        </div>

        <aside aria-label="About this clip" className="hidden w-[344px] shrink-0 flex-col gap-7 lg:flex">
          <section className="rounded-[24px] border border-line bg-surface p-5">
            <div className="flex items-center gap-3">
              <UserAvatar src={reel.author.avatarUrl} alt="" size={48} ring="story" />
              <div className="min-w-0 flex-1">
                <Link href={`/u/${reel.author.username}`} className="block truncate text-title-m hover:underline">
                  {reel.author.displayName}
                </Link>
                <p className="truncate text-caption text-faint">@{reel.author.username} · 18.2K followers</p>
              </div>
              <FollowButton key={reel.author.id} userId={reel.author.id} name={reel.author.displayName} size="sm" />
            </div>
            <p className="mt-3 text-body-m text-muted-foreground">
              Motorbike trips around Kampot &amp; Kep 🛵 weekend waterfalls, pepper farms, river sunsets.
            </p>
          </section>
          <section className="flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
            <span className="flex size-12 items-center justify-center rounded-[14px] bg-sunrise text-white">
              <Music className="size-6" />
            </span>
            <Link href={`/sounds/${reel.sound.id}`} className="min-w-0 flex-1 hover:underline">
              <span className="block truncate text-title-s">
                {reel.sound.title} · {reel.sound.artist}
              </span>
              <span className="block text-caption text-faint">
                Used in {reel.sound.useCount.toLocaleString("en-US")} clips
              </span>
            </Link>
            <Button size="sm" variant="secondary" asChild>
              <Link href="/clips/upload">Use</Link>
            </Button>
          </section>
          <section aria-labelledby="clip-comments" className="flex flex-col gap-4">
            <PanelHeader
              title={<span id="clip-comments">Comments · {reel.commentCount}</span>}
              href={`/clips?c=${reel.id}`}
            />
            <ul className="flex flex-col gap-4">
              {comments.slice(0, 3).map((c) => (
                <CommentItem key={c.id} comment={{ ...c, replies: undefined, isPinned: false }} />
              ))}
            </ul>
            <CommentComposer postId={reel.id} />
          </section>
          <section aria-labelledby="clip-more" className="flex flex-col gap-3">
            <h2 id="clip-more" className="text-title-l">
              More from @{reel.author.username}
            </h2>
            <ul className="grid grid-cols-3 gap-2">
              {more.map((m) => (
                <li key={m} className="relative aspect-[109/194] overflow-hidden rounded-[14px]">
                  <Image src={m} alt="" fill sizes="110px" className="object-cover" />
                  <span className="absolute bottom-2 left-2 flex items-center gap-1 text-label-s text-white drop-shadow">
                    <Play className="size-3 fill-current" /> 12.4K
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  )
}

/** One clip: poster/video + overlays + action rail */
function ClipStage({ reel }: { reel: ReelResponse }) {
  const [liked, setLiked] = useState(reel.likedByMe)
  const [saved, setSaved] = useState(reel.savedByMe)
  const [muted, setMuted] = useState(true)
  const [paused, setPaused] = useState(false)
  return (
    <div className="group relative size-full">
      <Image
        src={reel.coverUrl}
        alt={reel.caption}
        fill
        sizes="(min-width: 768px) 470px, 100vw"
        className="object-cover"
        priority
      />
      <button
        type="button"
        aria-label={paused ? "Play" : "Pause"}
        onClick={() => setPaused((p) => !p)}
        className="absolute inset-0 outline-none"
      >
        {paused && (
          <span className="absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white">
            <Play className="ml-1 size-7 fill-current" />
          </span>
        )}
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.55))]" />
      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Unmute" : "Mute"}
        className="absolute top-16 right-4 flex size-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm outline-none focus-visible:shadow-focus md:top-4"
      >
        {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
      </button>

      {/* Action rail */}
      <div className="absolute right-3 bottom-[112px] flex flex-col items-center gap-1 rounded-full border border-white/15 bg-white/15 px-1.5 py-3 text-white backdrop-blur-md md:bottom-5">
        <RailButton
          label={liked ? "Unlike" : "Like"}
          pressed={liked}
          onClick={() => setLiked((l) => !l)}
          count={compactNumber(reel.likeCount + (liked && !reel.likedByMe ? 1 : 0))}
        >
          <Heart className={cn("size-6", liked && "fill-pink text-pink")} />
        </RailButton>
        <RailButton label="Comments" count={compactNumber(reel.commentCount)}>
          <MessageCircle className="size-6" />
        </RailButton>
        <RailButton
          label={saved ? "Unsave" : "Save"}
          pressed={saved}
          onClick={() => (setSaved((s) => !s), toast.success(saved ? "Removed from saved" : "Saved"))}
          count="Save"
        >
          <Bookmark className={cn("size-6", saved && "fill-current")} />
        </RailButton>
        <ShareDialog url={`/clips?c=${reel.id}`} title={reel.author.displayName}>
          <button
            type="button"
            className="flex w-14 flex-col items-center gap-0.5 rounded-[14px] py-1 text-label-s outline-none focus-visible:shadow-focus"
          >
            <Send className="size-6" />
            Share
          </button>
        </ShareDialog>
      </div>

      {/* Caption */}
      <div className="absolute right-20 bottom-[112px] left-4 text-white md:bottom-5">
        <div className="flex items-center gap-2">
          <UserAvatar src={reel.author.avatarUrl} alt="" size={32} ring="story" />
          <Link href={`/u/${reel.author.username}`} className="text-title-m drop-shadow hover:underline">
            {reel.author.username}
          </Link>
          <button
            type="button"
            className="rounded-full border border-white/60 px-2.5 py-0.5 text-label-s hover:bg-white/15"
          >
            Follow
          </button>
        </div>
        <p className="mt-2 line-clamp-2 text-body-m drop-shadow">{reel.caption}</p>
        <Link
          href={`/sounds/${reel.sound.id}`}
          className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-label-s backdrop-blur-md hover:bg-white/25"
        >
          <Music className="size-3.5 shrink-0" />
          <span className="truncate">
            {reel.sound.title} · {reel.sound.artist}
          </span>
        </Link>
      </div>
      <div className="absolute inset-x-4 bottom-[100px] h-[3px] overflow-hidden rounded-full bg-white/30 md:bottom-2">
        <span
          className={cn("block h-full w-full origin-left rounded-full bg-white", !paused && "animate-progress")}
          style={{ animationDuration: `${reel.durationMs}ms` }}
        />
      </div>
    </div>
  )
}

function RailButton({
  children,
  label,
  count,
  pressed,
  onClick,
}: {
  children: React.ReactNode
  label: string
  count: string
  pressed?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="flex w-14 flex-col items-center gap-0.5 rounded-[14px] py-1 text-label-s outline-none focus-visible:shadow-focus"
    >
      {children}
      <span aria-hidden="true">{count}</span>
    </button>
  )
}
