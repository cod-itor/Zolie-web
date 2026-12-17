"use client"

/**
 * Square post tiles and tall Clip tiles for profile grids (posts, pinned, saved, collections).
 * Images fade in via RemoteImage; video tiles only attach their source when visible
 * (preload="metadata", so only the first frame loads). Hover/focus prefetches the destination.
 */
import { useEffect, useRef, useState, ViewTransition } from "react"
import Link from "next/link"
import { AudioLines, BarChart3, Layers, Pin, Play, Video } from "lucide-react"

import { RemoteImage } from "@/components/shared/remote-image"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { compactNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { PostResponse, ReelResponse } from "@/types/api"

import { postTile } from "./profile-utils"

/** Sets `visible` once the element is near the viewport (then stops observing). */
function useNearViewport<E extends Element>(rootMargin = "300px") {
  const ref = useRef<E>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setVisible(true), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [visible, rootMargin])
  return [ref, visible] as const
}

function VideoFrame({ src, className }: { src: string | null; className?: string }) {
  const [ref, visible] = useNearViewport<HTMLVideoElement>()
  return (
    <video
      ref={ref}
      src={visible && src ? `${src}#t=0.1` : undefined}
      preload="metadata"
      muted
      playsInline
      aria-hidden="true"
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
  )
}

export function PostTile({
  post,
  priority,
  onExpired,
  style,
  action,
  leaving,
}: {
  post: PostResponse
  priority?: boolean
  onExpired?: () => void
  style?: React.CSSProperties
  /** Extra control in the corner (e.g. add to collection) */
  action?: React.ReactNode
  /** Collapse out before removal */
  leaving?: boolean
}) {
  const { t, locale } = useLocale()
  const tile = postTile(post)
  const warm = () => prefetch(keys.post(post.id), () => api.posts.get(post.id))
  const label = post.caption?.trim() || t({ en: "Post", km: "ការបង្ហោះ" })
  return (
    <li
      style={leaving ? undefined : style}
      className={cn(
        "group relative transition-[opacity,transform] duration-standard ease-exit",
        style && !leaving && "animate-enter stagger",
        leaving && "scale-90 opacity-0",
      )}
    >
      <Link
        href={`/post/${post.id}`}
        onMouseEnter={warm}
        onFocus={warm}
        aria-label={label}
        className="relative block aspect-square overflow-hidden bg-subtle outline-none focus-visible:shadow-focus md:rounded-[16px]"
      >
        {tile.kind === "image" || tile.kind === "video" ? (
          <ViewTransition name={`post-media-${post.id}`} share="morph" default="none">
            <span className="absolute inset-0 block transition-transform duration-large ease-enter group-hover:scale-[1.04]">
              {tile.kind === "image" ? (
                <RemoteImage
                  src={tile.src}
                  alt=""
                  fill
                  priority={priority}
                  sizes="(min-width: 1024px) 270px, 33vw"
                  className="object-cover"
                  onExpired={onExpired}
                />
              ) : (
                <VideoFrame src={tile.src} />
              )}
            </span>
          </ViewTransition>
        ) : (
          <span
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center",
              tile.kind === "text" && !tile.background && "bg-brand-soft text-on-soft",
            )}
            style={tile.kind === "text" && tile.background ? { background: tile.background, color: "#fff" } : undefined}
          >
            {tile.kind === "poll" && <BarChart3 className="size-6 text-brand-text" aria-hidden="true" />}
            {tile.kind === "audio" && <AudioLines className="size-6 text-brand-text" aria-hidden="true" />}
            <span lang={locale} className="line-clamp-4 text-label-m md:text-title-s">
              {tile.text}
            </span>
          </span>
        )}
        {post.isPinned ? (
          <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-label-s text-white">
            <Pin className="size-3" aria-hidden="true" /> {t({ en: "Pinned", km: "បានខ្ទាស់" })}
          </span>
        ) : (tile.kind === "image" || tile.kind === "video") && (tile.multi || tile.kind === "video") ? (
          <span
            className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-black/55 text-white"
            aria-label={tile.multi ? t({ en: "Several photos", km: "រូបច្រើន" }) : t({ en: "Video", km: "វីដេអូ" })}
          >
            {tile.multi ? <Layers className="size-3.5" /> : <Video className="size-3.5" />}
          </span>
        ) : null}
      </Link>
      {action && <div className="absolute top-1.5 right-1.5">{action}</div>}
    </li>
  )
}

export function ReelTile({
  reel,
  priority,
  onExpired,
  style,
  action,
  leaving,
}: {
  reel: ReelResponse
  priority?: boolean
  onExpired?: () => void
  style?: React.CSSProperties
  action?: React.ReactNode
  leaving?: boolean
}) {
  const { t } = useLocale()
  const warm = () => prefetch(keys.reel(reel.id), () => api.reels.get(reel.id))
  return (
    <li
      style={leaving ? undefined : style}
      className={cn(
        "group relative transition-[opacity,transform] duration-standard ease-exit",
        style && !leaving && "animate-enter stagger",
        leaving && "scale-90 opacity-0",
      )}
    >
      <Link
        href={`/clips?id=${reel.id}`}
        onMouseEnter={warm}
        onFocus={warm}
        aria-label={reel.caption?.trim() || t({ en: "Clip", km: "ក្លីប" })}
        className="relative block aspect-[9/16] overflow-hidden bg-subtle outline-none focus-visible:shadow-focus md:rounded-[16px]"
      >
        <span className="absolute inset-0 block transition-transform duration-large ease-enter group-hover:scale-[1.04]">
          {reel.thumbnailUrl ? (
            <RemoteImage
              src={reel.thumbnailUrl}
              alt=""
              fill
              priority={priority}
              sizes="(min-width: 1024px) 270px, 33vw"
              className="object-cover"
              onExpired={onExpired}
            />
          ) : (
            <VideoFrame src={reel.videoUrl} />
          )}
        </span>
        {reel.status !== "ready" && (
          <span className="absolute inset-x-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-center text-label-s text-white">
            {reel.status === "failed" ? t({ en: "Failed", km: "បរាជ័យ" }) : t({ en: "Processing…", km: "កំពុងដំណើរការ…" })}
          </span>
        )}
        <span className="absolute bottom-2 left-2 flex items-center gap-1 text-label-s text-white drop-shadow">
          <Play className="size-3 fill-current" aria-hidden="true" /> {compactNumber(reel.viewCount)}
        </span>
      </Link>
      {action && <div className="absolute top-1.5 right-1.5">{action}</div>}
    </li>
  )
}

export function GridSkeleton({ count = 9, tall }: { count?: number; tall?: boolean }) {
  return (
    <ul className="mt-4 grid grid-cols-3 gap-1 md:gap-3" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton className={cn("w-full rounded-none md:rounded-[16px]", tall ? "aspect-[9/16]" : "aspect-square")} />
        </li>
      ))}
    </ul>
  )
}
