import Image from "next/image"
import { UserRound } from "lucide-react"
import { cn } from "@/lib/utils"

import { isRemote } from "@/lib/media"

type Ring = "none" | "story" | "close-friends" | "seen"

const ringClass: Record<Ring, string> = {
  none: "",
  story: "bg-[conic-gradient(from_200deg,#f5a524,#f43f6e,#7b2ff2,#f5a524)]",
  "close-friends": "bg-[#22c55e]",
  seen: "bg-line-default",
}

/**
 * Avatar with optional story ring and online dot (Figma "Avatar" + "Story ring").
 * `size` is the outer size in px.
 */
export function UserAvatar({
  src,
  alt,
  size = 40,
  ring = "none",
  online = false,
  className,
  priority,
}: {
  /** API avatarUrl (may be null) or a local path */
  src: string | null | undefined
  alt: string
  size?: number
  ring?: Ring
  online?: boolean
  className?: string
  priority?: boolean
}) {
  const hasRing = ring !== "none"
  const pad = hasRing ? Math.max(2, Math.round(size * 0.04)) : 0
  const gap = hasRing ? Math.max(2, Math.round(size * 0.04)) : 0
  // Presence dot: proportional on small avatars, capped at 18px on big profile photos
  const dot = Math.min(18, Math.max(10, Math.round(size * 0.26)))
  return (
    <span
      className={cn("relative inline-flex shrink-0 rounded-full", hasRing && ringClass[ring], className)}
      style={{ width: size, height: size, padding: pad }}
    >
      <span
        className={cn("relative block size-full overflow-hidden rounded-full bg-subtle", hasRing && "ring-surface")}
        style={hasRing ? { boxShadow: `0 0 0 ${gap}px var(--zo-bg-surface)` } : undefined}
      >
        {src ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={`${size * 2}px`}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            unoptimized={isRemote(src)}
            className="object-cover"
          />
        ) : (
          // No photo yet: neutral placeholder instead of a broken image
          <span
            role={alt ? "img" : undefined}
            aria-label={alt || undefined}
            className="flex size-full items-center justify-center text-faint"
          >
            <UserRound className="size-[55%]" strokeWidth={1.6} aria-hidden="true" />
          </span>
        )}
      </span>
      {online && (
        <span
          aria-label="Online"
          className={cn(
            "absolute rounded-full bg-online",
            size >= 96
              ? "right-[9%] bottom-[9%] border-[3px] border-surface"
              : "right-[2%] bottom-[2%] border-2 border-surface",
          )}
          style={{ width: dot, height: dot }}
        />
      )}
    </span>
  )
}

export function AvatarStack({
  srcs,
  size = 24,
  className,
}: {
  srcs: (string | null | undefined)[]
  size?: number
  className?: string
}) {
  return (
    <span className={cn("flex items-center", className)} aria-hidden="true">
      {srcs.map((s, i) => (
        <span
          key={(s ?? "none") + i}
          className="relative overflow-hidden rounded-full border-2 border-surface bg-subtle"
          style={{ width: size, height: size, marginLeft: i === 0 ? 0 : -size * 0.3 }}
        >
          {s ? (
            <Image src={s} alt="" fill sizes={`${size * 2}px`} unoptimized={isRemote(s)} className="object-cover" />
          ) : (
            <UserRound className="size-full p-[18%] text-faint" strokeWidth={1.6} />
          )}
        </span>
      ))}
    </span>
  )
}
