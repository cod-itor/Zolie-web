"use client"

/**
 * Building blocks for discovery pages (search, hashtag, place, sound): underline tabs with a sliding
 * indicator, post and Clip grids over cursor lists, and their skeletons.
 */
import { ViewTransition } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { AudioLines, ChartColumn, Eye, Images, Loader2, Play } from "lucide-react"
import { cn } from "@/lib/utils"

import { textBackground } from "@/components/feed/post-utils"
import { staggerStyle } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { prefetch } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { api } from "@/lib/api"
import { compactNumber, duration } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import type { PostResponse, ReelResponse } from "@/types/api"

export function TabsRow<T extends string>({
  tabs,
  value,
  onChange,
  label,
  className,
}: {
  tabs: { id: T; label: Copy }[]
  value: T
  onChange: (id: T) => void
  label: string
  className?: string
}) {
  const { t, locale } = useLocale()
  return (
    <SegmentedTabs<T>
      variant="underline"
      stretch
      ariaLabel={label}
      value={value}
      onChange={onChange}
      className={cn("mt-6", className)}
      items={tabs.map((x) => ({ id: x.id, label: t(x.label), lang: locale }))}
    />
  )
}

/** Square tile for a post: first media, or the text on its background, or a poll/audio badge. */
export function PostTile({
  post,
  style,
  priority,
}: {
  post: PostResponse
  style?: React.CSSProperties
  priority?: boolean
}) {
  const { mutate } = useSWRConfig()
  const first = post.media[0]
  const warm = () => void mutate(keys.post(post.id), post, { revalidate: false })
  const bg = textBackground(post.textBackground)
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link
        href={`/post/${post.id}`}
        onMouseEnter={warm}
        onFocus={warm}
        onTouchStart={warm}
        aria-label={post.caption?.slice(0, 80) || post.author.displayName}
        className="group relative block aspect-square overflow-hidden rounded-[18px] bg-subtle outline-none focus-visible:shadow-focus"
      >
        <ViewTransition name={`post-media-${post.id}`} share="morph" default="none">
          <span className="absolute inset-0 block">
            {first && first.kind !== "audio" ? (
              first.kind === "video" && !first.url ? (
                <span className="flex size-full items-center justify-center bg-black">
                  <Loader2 className="size-5 animate-spin text-white/70" />
                </span>
              ) : first.kind === "video" ? (
                <video
                  src={first.url ?? undefined}
                  muted
                  playsInline
                  preload="metadata"
                  className="size-full object-cover"
                />
              ) : (
                <RemoteImage
                  src={first.url}
                  alt=""
                  fill
                  priority={priority}
                  sizes="(min-width: 768px) 280px, 50vw"
                  className="object-cover transition-transform duration-large ease-enter group-hover:scale-105"
                />
              )
            ) : (
              <span
                className={cn("flex size-full items-center justify-center p-3 text-center", bg.className)}
                style={bg.color ? { background: bg.color } : undefined}
              >
                <span
                  lang={/[ក-៿]/.test(post.caption ?? "") ? "km" : undefined}
                  className="line-clamp-5 text-label-m break-words text-white drop-shadow-sm"
                >
                  {post.caption}
                </span>
              </span>
            )}
          </span>
        </ViewTransition>
        <span className="absolute top-2 right-2 flex gap-1">
          {post.type === "carousel" && <Badge icon={<Images className="size-3" />} />}
          {post.type === "video" && <Badge icon={<Play className="size-3 fill-current" />} />}
          {post.type === "poll" && <Badge icon={<ChartColumn className="size-3" />} />}
          {post.type === "audio" && <Badge icon={<AudioLines className="size-3" />} />}
        </span>
      </Link>
    </li>
  )
}

const Badge = ({ icon }: { icon: React.ReactNode }) => (
  <span className="flex size-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
    {icon}
  </span>
)

export function PostGrid({ posts, firstLoad }: { posts: PostResponse[]; firstLoad: boolean }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3">
      {posts.map((p, i) => (
        <PostTile key={p.id} post={p} priority={i < 3} style={staggerStyle(i, firstLoad)} />
      ))}
    </ul>
  )
}

/** Clip thumbnail (9:16) linking into Clips. */
export function ReelTile({ reel, style }: { reel: ReelResponse; style?: React.CSSProperties }) {
  const { t, locale } = useLocale()
  return (
    <li style={style} className={style ? "animate-enter stagger" : undefined}>
      <Link
        href={`/clips?id=${reel.id}`}
        onMouseEnter={() => prefetch(keys.reel(reel.id), () => api.reels.get(reel.id))}
        className="group relative block aspect-[9/16] overflow-hidden rounded-[18px] bg-black outline-none focus-visible:shadow-focus"
      >
        {reel.thumbnailUrl ? (
          <RemoteImage
            src={reel.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 200px, 45vw"
            className="object-cover transition-transform duration-large ease-enter group-hover:scale-105"
          />
        ) : reel.status !== "ready" ? (
          <span
            lang={locale}
            className="flex size-full flex-col items-center justify-center gap-2 text-label-s text-white/70"
          >
            <Loader2 className="size-5 animate-spin" /> {t({ en: "Processing", km: "កំពុងរៀបចំ" })}
          </span>
        ) : (
          <span className="flex size-full items-center justify-center bg-sunrise">
            <Play className="size-8 fill-current text-white" />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.7))] p-3 pt-10 text-white">
          {reel.caption && <span className="line-clamp-2 text-label-m">{reel.caption}</span>}
          <span className="mt-1 flex items-center gap-2 text-label-s">
            <span className="flex items-center gap-1">
              <Eye className="size-3" /> {compactNumber(reel.viewCount)}
            </span>
            <span className="opacity-80">{duration(reel.durationMs)}</span>
          </span>
        </span>
      </Link>
    </li>
  )
}

export function ReelGrid({ reels, firstLoad }: { reels: ReelResponse[]; firstLoad: boolean }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {reels.map((r, i) => (
        <ReelTile key={r.id} reel={r} style={staggerStyle(i, firstLoad)} />
      ))}
    </ul>
  )
}

export function GridSkeleton({ count = 9, tall = false }: { count?: number; tall?: boolean }) {
  return (
    <ul
      className={cn(
        "mt-4 grid gap-2",
        tall ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3",
      )}
      aria-busy="true"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Skeleton className={cn("w-full rounded-[18px]", tall ? "aspect-[9/16]" : "aspect-square")} />
        </li>
      ))}
    </ul>
  )
}

/** Calm empty line for a grid tab. */
export function GridEmpty({ text }: { text: Copy }) {
  const { t, locale } = useLocale()
  return (
    <p
      lang={locale}
      className="mt-6 animate-fade-in rounded-[20px] border border-line bg-surface px-6 py-10 text-center text-body-m text-muted-foreground"
    >
      {t(text)}
    </p>
  )
}
