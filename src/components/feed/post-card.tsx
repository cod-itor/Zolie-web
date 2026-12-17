"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import {
  Bookmark,
  Ellipsis,
  EyeOff,
  Flag,
  Globe,
  Heart,
  Link as LinkIcon,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  Star,
  UserMinus,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { RelativeTime } from "@/components/shared/relative-time"
import { RichText } from "@/components/shared/rich-text"
import { VerifiedBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { reactToPost, savePost } from "@/lib/api/mutations"
import { compactNumber, fullNumber } from "@/lib/format"
import { reactionEmoji, reactionLabel } from "@/lib/reactions"
import type { Audience, PostResponse, ReactionType } from "@/types/api"

import { PollView } from "./poll"
import { AudioPlayer, Carousel, SinglePhoto, TextPostCard, VideoPoster } from "./post-media"
import { useAuthGate, useIsGuest } from "@/components/guest/auth-gate"
import { ReportDialog } from "@/components/report/report-flow"

import { ReactionPicker } from "./reaction-picker"
import { ShareDialog } from "./share-dialog"

const AUDIENCE: Record<Audience, { label: string; icon: typeof Globe }> = {
  PUBLIC: { label: "Public", icon: Globe },
  FOLLOWERS: { label: "Followers", icon: Users },
  CLOSE_FRIENDS: { label: "Close friends", icon: Star },
  ONLY_ME: { label: "Only me", icon: Lock },
}

/** Post card for every post type (Figma: Post card — Text, Photo, Carousel, Video, Poll, Audio). */
export function PostCard({
  post,
  priority,
  storyRing,
  className,
}: {
  post: PostResponse
  priority?: boolean
  storyRing?: boolean
  className?: string
}) {
  const [reaction, setReaction] = useState<ReactionType | null>(post.myReaction)
  const [likes, setLikes] = useState(post.likeCount)
  const [saved, setSaved] = useState(post.isSaved)
  const [hidden, setHidden] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPress = useRef(false)
  const aud = AUDIENCE[post.audience]
  const href = `/post/${post.id}`
  const gate = useAuthGate()
  const firstName = post.author.displayName.split(" ")[0]

  function react(type: ReactionType | null) {
    if (gate({ action: "react", name: firstName })) {
      setPickerOpen(false)
      return
    }
    setLikes((n) => n + (type && !reaction ? 1 : !type && reaction ? -1 : 0))
    setReaction(type)
    setPickerOpen(false)
    void reactToPost(post.id, type)
  }

  function openPickerSoon() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setPickerOpen(true), 450)
  }
  function closePickerSoon() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = setTimeout(() => setPickerOpen(false), 300)
  }

  if (hidden) {
    return (
      <article className={cn("flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4", className)}>
        <EyeOff className="size-5 text-muted-foreground" />
        <div className="flex-1">
          <p className="text-title-s">Post hidden</p>
          <p className="text-body-s text-muted-foreground">
            You’ll see fewer posts like this from {post.author.displayName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHidden(false)}
          className="rounded-full px-3 py-2 text-label-m text-brand-text hover:bg-brand-soft"
        >
          Undo
        </button>
      </article>
    )
  }

  return (
    <article
      aria-labelledby={`post-${post.id}-author`}
      className={cn("relative flex flex-col gap-3 rounded-[24px] border border-line bg-surface pt-4 pb-2", className)}
    >
      {/* Header */}
      <header className="flex items-center gap-3 pr-3 pl-4">
        <Link href={`/u/${post.author.username}`} className="rounded-full outline-none focus-visible:shadow-focus">
          <UserAvatar src={post.author.avatarUrl} alt="" size={40} ring={storyRing ? "story" : "none"} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Link
              id={`post-${post.id}-author`}
              href={`/u/${post.author.username}`}
              className="truncate text-title-s text-foreground hover:underline"
            >
              {post.author.displayName}
            </Link>
            {post.author.isVerified && <VerifiedBadge />}
          </div>
          <p className="flex items-center gap-1 truncate text-caption text-faint">
            <span>@{post.author.username}</span>
            <span aria-hidden="true">·</span>
            <Link href={href} className="hover:underline">
              <RelativeTime iso={post.createdAt} />
            </Link>
            {post.location && (
              <>
                <span aria-hidden="true">·</span>
                <MapPin className="size-[13px]" aria-hidden="true" />
                <Link href={`/place/${post.location.id}`} className="truncate text-muted-foreground hover:underline">
                  {post.location.nameEn}
                </Link>
              </>
            )}
          </p>
        </div>
        <span className="hidden items-center gap-1 rounded-full bg-subtle px-2 py-1 text-label-s text-muted-foreground sm:inline-flex">
          <aud.icon className="size-3.5" aria-hidden="true" />
          {aud.label}
        </span>
        <span
          className="inline-flex size-7 items-center justify-center rounded-full bg-subtle sm:hidden"
          title={aud.label}
        >
          <aud.icon className="size-3.5 text-muted-foreground" aria-label={aud.label} />
        </span>
        <PostMenu post={post} onHide={() => setHidden(true)} saved={saved} onSave={() => setSaved((s) => !s)} />
      </header>

      {/* Caption (text posts put the text on the gradient instead) */}
      {post.type !== "TEXT" && post.caption && (
        <div className="px-4">
          <RichText text={post.caption} className="text-body-l text-foreground" />
        </div>
      )}

      {/* Media */}
      <div className={cn(post.type === "POLL" ? "" : "px-3")}>
        {post.type === "TEXT" && <TextPostCard text={post.caption} background={post.textBackground} />}
        {post.type === "PHOTO" && post.media[0] && <SinglePhoto item={post.media[0]} priority={priority} />}
        {post.type === "CAROUSEL" && <Carousel items={post.media} />}
        {post.type === "VIDEO" && post.media[0] && <VideoPoster item={post.media[0]} />}
        {post.type === "POLL" && post.poll && <PollView postId={post.id} poll={post.poll} />}
        {post.type === "AUDIO" && post.audio && <AudioPlayer track={post.audio} />}
      </div>

      {/* Reaction summary */}
      <div className="flex items-center gap-2 px-4">
        <span className="flex items-center" aria-hidden="true">
          {post.topReactions.map((r, i) => (
            <span
              key={r}
              className={cn(
                "flex size-6 items-center justify-center rounded-full border-2 border-surface bg-subtle text-caption",
                i < post.topReactions.length - 1 && "-mr-1.5",
              )}
            >
              {reactionEmoji(r)}
            </span>
          ))}
        </span>
        <p className="min-w-0 flex-1 truncate text-caption text-muted-foreground">
          {post.reactedByName
            ? `${post.reactedByName} and ${fullNumber(Math.max(0, likes - 1))} others`
            : `${fullNumber(likes)} reactions`}
        </p>
        <Link href={href} className="shrink-0 text-caption text-faint hover:underline">
          {fullNumber(post.commentCount)} comments · {fullNumber(post.shareCount)} shares
        </Link>
      </div>

      <div className="px-4">
        <div className="h-px bg-line" />
      </div>

      {/* Actions */}
      <div className="relative flex items-center gap-0.5 px-2">
        <div className="relative" onMouseEnter={openPickerSoon} onMouseLeave={closePickerSoon} onFocus={openPickerSoon}>
          {pickerOpen && (
            <ReactionPicker
              value={reaction}
              onPick={(t) => react(t === reaction ? null : t)}
              className="absolute bottom-[calc(100%+8px)] left-0 z-20"
            />
          )}
          <button
            type="button"
            aria-pressed={!!reaction}
            aria-label={
              reaction ? `Reacted ${reactionLabel(reaction)}. ${likes} reactions` : `React. ${likes} reactions`
            }
            onClick={() => {
              if (longPress.current) {
                longPress.current = false
                return
              }
              react(reaction ? null : "LOVE")
            }}
            onPointerDown={(e) => {
              if (e.pointerType !== "touch") return
              hoverTimer.current = setTimeout(() => {
                longPress.current = true
                setPickerOpen(true)
              }, 400)
            }}
            onPointerUp={() => hoverTimer.current && clearTimeout(hoverTimer.current)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault()
                setPickerOpen(true)
              }
              if (e.key === "Escape") setPickerOpen(false)
            }}
            className={cn(
              "flex h-10 items-center gap-1.5 rounded-full px-3 text-label-m transition-colors outline-none select-none focus-visible:shadow-focus",
              reaction ? "bg-brand-soft text-on-soft" : "text-muted-foreground hover:bg-subtle",
            )}
          >
            {reaction ? (
              <span className="text-body-l leading-none" aria-hidden="true">
                {reactionEmoji(reaction)}
              </span>
            ) : (
              <Heart className="size-[22px]" strokeWidth={1.8} />
            )}
            {compactNumber(likes)}
          </button>
        </div>
        <Link
          href={href}
          data-guest-ok
          onClick={(e) => gate({ action: "comment", name: firstName }) && e.preventDefault()}
          aria-label={`${post.commentCount} comments`}
          className="flex h-10 items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
        >
          <MessageCircle className="size-[22px]" strokeWidth={1.8} />
          {compactNumber(post.commentCount)}
        </Link>
        <ShareDialog url={href} title={post.author.displayName}>
          <button
            type="button"
            aria-label={`Share. ${post.shareCount} shares`}
            className="flex h-10 items-center gap-1.5 rounded-full px-3 text-label-m text-muted-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
          >
            <Send className="size-[22px]" strokeWidth={1.8} />
            {compactNumber(post.shareCount)}
          </button>
        </ShareDialog>
        <div className="flex-1" />
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? "Remove from saved" : "Save post"}
          onClick={() => {
            if (gate({ action: "save" })) return
            setSaved((s) => !s)
            void savePost(post.id, !saved)
            toast.success(saved ? "Removed from saved" : "Saved to your collection")
          }}
          className="flex size-9 items-center justify-center rounded-full transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
        >
          <Bookmark
            className={cn("size-5", saved ? "fill-primary text-primary" : "text-foreground")}
            strokeWidth={1.8}
          />
        </button>
      </div>
    </article>
  )
}

function PostMenu({
  post,
  onHide,
  saved,
  onSave,
}: {
  post: PostResponse
  onHide: () => void
  saved: boolean
  onSave: () => void
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const gate = useAuthGate()
  const guest = useIsGuest()
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Post options"
            className="flex size-9 items-center justify-center rounded-full text-foreground transition-colors outline-none hover:bg-subtle focus-visible:shadow-focus"
          >
            <Ellipsis className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => gate({ action: "save" }) || onSave()}>
            <Bookmark /> {saved ? "Unsave" : "Save"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              void navigator.clipboard?.writeText(`${location.origin}/post/${post.id}`)
              toast.success("Link copied")
            }}
          >
            <LinkIcon /> Copy link
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onHide}>
            <EyeOff /> Not interested
          </DropdownMenuItem>
          {!guest && (
            <DropdownMenuItem onSelect={() => toast(`You unfollowed ${post.author.displayName}`)}>
              <UserMinus /> Unfollow @{post.author.username}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => gate({ action: "more" }) || setReportOpen(true)}>
            <Flag /> Report post
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        target={{
          type: post.type === "VIDEO" ? "clip" : "post",
          id: post.id,
          ownerName: post.author.displayName.split(" ")[0],
        }}
      />
    </>
  )
}
