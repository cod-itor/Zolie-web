"use client"

/**
 * One clip: poster → video (mounted only near the visible clip, played only while visible),
 * overlays, action rail and caption. Watch time goes to the shared WatchBuffer.
 */
import { memo, useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  Bookmark,
  Ellipsis,
  Flag,
  FolderPlus,
  Heart,
  Link2,
  Loader2,
  MessageCircle,
  Music,
  Play,
  Send,
  Trash2,
  TriangleAlert,
  Volume2,
  VolumeX,
} from "lucide-react"
import { toast } from "sonner"

import { ShareDialog } from "@/components/feed/share-dialog"
import { FollowButton } from "@/components/profile/follow-button"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { compactNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { useWatch } from "@/lib/realtime/realtime"
import { cn } from "@/lib/utils"
import type { ReelResponse } from "@/types/api"

import { clipUrl, watchedDelta, type WatchBuffer } from "./clip-utils"
import { useOrigin } from "./use-origin"

export interface ClipActions {
  like: (reel: ReelResponse, opts?: { onlyLike?: boolean }) => void
  save: (reel: ReelResponse) => void
  shared: (reel: ReelResponse) => void
  openComments: (reel: ReelResponse) => void
  report: (reel: ReelResponse) => void
  /** Open "Save to collection" (signed-in) */
  collect: (reel: ReelResponse) => void
  remove: (reel: ReelResponse) => void
  /** Presigned URL expired → fetch a fresh copy of this clip */
  refetch: (reel: ReelResponse) => void
}

/** Memoised: a swipe re-renders only the clips whose active / near state changed. */
export const ClipStage = memo(function ClipStage({
  reel,
  active,
  near,
  priority,
  muted,
  onToggleMute,
  views,
  actions,
  signedIn,
}: {
  reel: ReelResponse
  active: boolean
  near: boolean
  priority?: boolean
  muted: boolean
  onToggleMute: () => void
  views: WatchBuffer | null
  actions: ClipActions
  signedIn: boolean
}) {
  const { t, locale } = useLocale()
  const origin = useOrigin()
  const videoRef = useRef<HTMLVideoElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)
  const lastTime = useRef<number | null>(null)
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [paused, setPaused] = useState(false)
  /** Real state of the <video> (an off-screen or not-yet-started clip is not playing) */
  const [playing, setPlaying] = useState(false)
  const [frameReady, setFrameReady] = useState(false)
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([])
  const ready = reel.status === "ready"
  // Live counts / new comments for the clip on screen (server watch set)
  useWatch("reel", reel.id, active)
  const playable = near && ready && !!reel.videoUrl

  // Play only the visible clip; pause when it scrolls away or the tab is hidden
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (active && !paused) {
      v.play().catch(() => {
        // Autoplay refused (rare when muted): show the play button instead
        setPaused(true)
      })
    } else {
      v.pause()
    }
  }, [active, paused, playable])

  // Restart from the beginning whenever a clip becomes the visible one again
  useEffect(() => {
    if (!active) {
      lastTime.current = null
      const v = videoRef.current
      if (v && v.currentTime > 0) v.currentTime = 0
    }
  }, [active])

  useEffect(() => {
    const onVis = () => {
      const v = videoRef.current
      if (!v) return
      if (document.visibilityState === "hidden") v.pause()
      else if (active && !paused) void v.play().catch(() => {})
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [active, paused])

  useEffect(() => () => clearTimeout(clickTimer.current ?? undefined), [])

  // Progress bar: one transform write per frame while this clip plays (no React state, no layout)
  useEffect(() => {
    const v = videoRef.current
    const bar = barRef.current
    if (!v || !bar || !active || !playing) return
    let raf = 0
    const tick = () => {
      if (v.duration > 0) bar.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, playing])

  function onTimeUpdate(e: React.SyntheticEvent<HTMLVideoElement>) {
    const v = e.currentTarget
    const ms = watchedDelta(lastTime.current, v.currentTime)
    lastTime.current = v.currentTime
    if (ms > 0 && active) views?.add(reel.id, ms)
  }

  // Single tap = pause/play, double tap = like with a heart burst where you tapped
  function onStageClick(e: React.MouseEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const point = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    if (e.detail >= 2) {
      clearTimeout(clickTimer.current ?? undefined)
      setBursts((b) => [...b, { id: Date.now(), ...point }])
      actions.like(reel, { onlyLike: true })
      return
    }
    clickTimer.current = setTimeout(() => setPaused((p) => !p), 220)
  }

  const liked = reel.likedByMe
  const likeLabel = liked ? t({ en: "Unlike", km: "ឈប់ចូលចិត្ត" }) : t({ en: "Like", km: "ចូលចិត្ត" })

  return (
    <div className="group relative size-full overflow-hidden bg-black text-white">
      {/* Poster first (blurred fill behind for non-9:16 videos), video on top once near */}
      {/* Poster (or a shimmer when there is none) until the video has its first frame */}
      {!frameReady && !reel.thumbnailUrl && (
        <div className="shimmer absolute inset-0 bg-ink-raised" aria-hidden="true" />
      )}
      {/* every mounted clip (±2) keeps its poster ready, so nothing decodes mid-swipe */}
      {reel.thumbnailUrl && (
        <RemoteImage
          loading={priority ? undefined : "eager"}
          src={reel.thumbnailUrl}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 768px) 470px, 100vw"
          className="object-cover"
          placeholderClassName="bg-ink-raised"
          onExpired={() => actions.refetch(reel)}
        />
      )}
      {playable && (
        <video
          key={reel.videoUrl}
          ref={videoRef}
          src={reel.videoUrl ?? undefined}
          poster={reel.thumbnailUrl ?? undefined}
          preload={active ? "auto" : "metadata"}
          muted={muted}
          loop
          playsInline
          disablePictureInPicture
          onTimeUpdate={onTimeUpdate}
          onLoadedData={() => setFrameReady(true)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEmptied={() => setPlaying(false)}
          onError={() => actions.refetch(reel)}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-standard",
            frameReady || reel.thumbnailUrl ? "opacity-100" : "opacity-0",
          )}
          aria-label={reel.caption ?? t({ en: "Clip", km: "ក្លីប" })}
        />
      )}

      <button
        type="button"
        aria-label={playing && playable ? t({ en: "Pause", km: "ផ្អាក" }) : t({ en: "Play", km: "ចាក់" })}
        onClick={onStageClick}
        className="absolute inset-0 outline-none"
      >
        {active && paused && !playing && ready && (
          <span className="absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 animate-scale-in items-center justify-center rounded-full bg-black/50">
            <Play className="ml-1 size-7 fill-current" />
          </span>
        )}
      </button>
      {bursts.map((b) => (
        <span
          key={b.id}
          aria-hidden="true"
          onAnimationEnd={() => setBursts((all) => all.filter((x) => x.id !== b.id))}
          className="pointer-events-none absolute -mt-12 -ml-12 size-24 animate-burst"
          style={{ left: b.x, top: b.y }}
        >
          <Heart className="size-full fill-pink text-pink drop-shadow-lg" />
        </span>
      ))}

      {!ready && <ProcessingOverlay failed={reel.status === "failed"} />}

      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/60 via-black/25 to-transparent" />

      {ready && reel.videoUrl && (
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? t({ en: "Unmute", km: "បើកសំឡេង" }) : t({ en: "Mute", km: "បិទសំឡេង" })}
          aria-pressed={!muted}
          className="absolute top-16 right-4 flex size-10 press items-center justify-center rounded-full bg-black/50 outline-none focus-visible:shadow-focus md:top-4"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>
      )}

      {/* Action rail */}
      <div className="absolute right-3 bottom-[112px] flex flex-col items-center gap-1 rounded-full border border-white/10 bg-black/35 px-1.5 py-3 md:bottom-5 [&_svg]:drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
        <RailButton
          label={likeLabel}
          pressed={liked}
          onClick={() => actions.like(reel)}
          count={reel.likeCount > 0 ? compactNumber(reel.likeCount) : t({ en: "Like", km: "ចូលចិត្ត" })}
          disabled={!ready}
        >
          {liked && reel.myReaction && reel.myReaction !== "💜" ? (
            <span key="emoji" className="animate-pop text-[24px] leading-6">
              {reel.myReaction}
            </span>
          ) : (
            <Heart
              key={liked ? "on" : "off"}
              className={cn("size-6", liked && "animate-pop fill-pink text-pink")}
              aria-hidden="true"
            />
          )}
        </RailButton>
        <RailButton
          label={t({ en: "Comments", km: "មតិ" })}
          count={reel.commentCount > 0 ? compactNumber(reel.commentCount) : t({ en: "Comment", km: "មតិ" })}
          onClick={() => actions.openComments(reel)}
          disabled={!ready}
        >
          <MessageCircle className="size-6" aria-hidden="true" />
        </RailButton>
        <RailButton
          label={reel.savedByMe ? t({ en: "Unsave", km: "ឈប់រក្សាទុក" }) : t({ en: "Save", km: "រក្សាទុក" })}
          pressed={reel.savedByMe}
          onClick={() => actions.save(reel)}
          count={reel.savedByMe ? t({ en: "Saved", km: "បានរក្សា" }) : t({ en: "Save", km: "រក្សាទុក" })}
          disabled={!ready}
        >
          <Bookmark
            key={reel.savedByMe ? "on" : "off"}
            className={cn("size-6", reel.savedByMe && "animate-pop fill-current")}
            aria-hidden="true"
          />
        </RailButton>
        {ready ? (
          <ShareDialog
            url={clipUrl(origin, reel.id)}
            title={reel.caption ?? reel.author.displayName}
            onShared={() => actions.shared(reel)}
          >
            <button
              type="button"
              className="flex w-14 press flex-col items-center gap-0.5 rounded-[14px] py-1 text-label-s outline-none focus-visible:shadow-focus"
            >
              <Send className="size-6" aria-hidden="true" />
              <span lang={locale}>
                {reel.shareCount > 0 ? compactNumber(reel.shareCount) : t({ en: "Share", km: "ចែករំលែក" })}
              </span>
            </button>
          </ShareDialog>
        ) : null}
        <MoreMenu reel={reel} actions={actions} signedIn={signedIn} />
      </div>

      {/* Caption */}
      <div className="absolute right-20 bottom-[112px] left-4 md:bottom-5">
        <div className="flex items-center gap-2">
          <Link
            href={`/u/${reel.author.username}`}
            className="flex min-w-0 items-center gap-2 outline-none focus-visible:shadow-focus"
          >
            <UserAvatar src={reel.author.avatarUrl} alt="" size={32} />
            <span className="truncate text-title-m drop-shadow hover:underline">{reel.author.username}</span>
          </Link>
          {active && signedIn && !reel.isMine && <AuthorFollow reel={reel} />}
        </div>
        {reel.caption && (
          <p dir="auto" className="mt-2 line-clamp-2 text-body-m [overflow-wrap:anywhere] drop-shadow">
            {reel.caption}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {reel.sound && (
            <Link
              href={`/sounds/${reel.sound.id}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-label-s outline-none hover:bg-black/55 focus-visible:shadow-focus"
            >
              <Music className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {reel.sound.title}
                {reel.sound.artistName ? ` · ${reel.sound.artistName}` : ""}
              </span>
            </Link>
          )}
          {reel.place && (
            <Link
              href={`/place/${reel.place.id}`}
              lang={locale}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-label-s outline-none hover:bg-black/55 focus-visible:shadow-focus"
            >
              <span className="truncate">
                📍 {locale === "km" && reel.place.nameKm ? reel.place.nameKm : reel.place.nameEn}
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Playback progress (transform only, written from timeupdate) */}
      <div
        className="absolute inset-x-4 bottom-[100px] h-[3px] overflow-hidden rounded-full bg-white/30 md:bottom-2"
        aria-hidden="true"
      >
        <span ref={barRef} className="block h-full w-full origin-left scale-x-0 rounded-full bg-white" />
      </div>
    </div>
  )
})

/** Follow button for the clip's author. ReelResponse has no follow status, so it comes from the profile. */
function AuthorFollow({ reel }: { reel: ReelResponse }) {
  const username = reel.author.username
  const profile = useApi(keys.profile(username), () => api.users.profile(username))
  const p = profile.data
  if (!p || p.isMe || p.followStatus === "following") return null
  return (
    <FollowButton
      userId={p.id}
      name={p.displayName}
      status={p.followStatus}
      followsMe={p.followsMe}
      size="sm"
      onChange={(followStatus) => void profile.mutate({ ...p, followStatus }, { revalidate: false })}
    />
  )
}

function MoreMenu({ reel, actions, signedIn }: { reel: ReelResponse; actions: ClipActions; signedIn: boolean }) {
  const { t, locale } = useLocale()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t({ en: "More options", km: "ជម្រើសផ្សេងទៀត" })}
          className="flex w-14 press items-center justify-center rounded-[14px] py-1.5 outline-none focus-visible:shadow-focus"
        >
          <Ellipsis className="size-6" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="left" lang={locale} className="min-w-48">
        <DropdownMenuItem
          onSelect={() => {
            void navigator.clipboard
              ?.writeText(clipUrl(window.location.origin, reel.id))
              .then(() => toast.success(t({ en: "Link copied", km: "បានចម្លងតំណ" })))
          }}
        >
          <Link2 /> {t({ en: "Copy link", km: "ចម្លងតំណ" })}
        </DropdownMenuItem>
        {signedIn && reel.status === "ready" && (
          <DropdownMenuItem onSelect={() => actions.collect(reel)}>
            <FolderPlus /> {t({ en: "Save to collection", km: "រក្សាទុកក្នុងបណ្តុំ" })}
          </DropdownMenuItem>
        )}
        {signedIn && !reel.isMine && (
          <DropdownMenuItem onSelect={() => actions.report(reel)}>
            <Flag /> {t({ en: "Report clip", km: "រាយការណ៍ក្លីប" })}
          </DropdownMenuItem>
        )}
        {reel.isMine && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => actions.remove(reel)}>
              <Trash2 /> {t({ en: "Delete clip", km: "លុបក្លីប" })}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ProcessingOverlay({ failed }: { failed: boolean }) {
  const { t, locale } = useLocale()
  return (
    <div
      className="absolute inset-0 flex animate-fade-in flex-col items-center justify-center gap-3 bg-[#170b2e]/80 px-8 text-center"
      aria-live="polite"
    >
      {failed ? (
        <TriangleAlert className="size-10 text-sun" aria-hidden="true" />
      ) : (
        <Loader2 className="size-10 animate-spin" aria-hidden="true" />
      )}
      <p lang={locale} className="text-title-m">
        {failed
          ? t({ en: "This clip couldn’t be processed", km: "មិនអាចរៀបចំក្លីបនេះបានទេ" })
          : t({ en: "Getting your clip ready…", km: "កំពុងរៀបចំក្លីបរបស់អ្នក…" })}
      </p>
      <p lang={locale} className="text-body-s text-white/75">
        {failed
          ? t({ en: "Try uploading the video again.", km: "សូមផ្ទុកវីដេអូឡើងម្តងទៀត។" })
          : t({ en: "This usually takes under a minute.", km: "ជាធម្មតាចំណាយពេលតិចជាងមួយនាទី។" })}
      </p>
    </div>
  )
}

function RailButton({
  children,
  label,
  count,
  pressed,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  label: string
  count: string
  pressed?: boolean
  onClick?: () => void
  disabled?: boolean
}) {
  const { locale } = useLocale()
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      disabled={disabled}
      className="flex w-16 press flex-col items-center gap-0.5 rounded-[14px] py-1 text-label-s outline-none focus-visible:shadow-focus disabled:opacity-40"
    >
      {children}
      <span aria-hidden="true" lang={locale} className="max-w-full truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
        {count}
      </span>
    </button>
  )
}
