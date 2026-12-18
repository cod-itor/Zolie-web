import Image from "next/image"
import { UserRound } from "lucide-react"
import { cn } from "@/lib/utils"

import { isRemote } from "@/lib/media"

type Ring = "none" | "story" | "close-friends" | "seen"

/**
 * No-photo fallback: initials on a soft tint picked from the name (the same person always gets the same
 * colour), like Telegram — far more alive than a grey silhouette when most of a new network has no photo.
 * Soft background + strong text from the same family keeps ≥ 4.5:1 in light and dark.
 */
const TINTS = [
  "bg-brand-soft text-on-soft",
  "bg-pink-soft text-danger",
  "bg-sun-soft text-warning",
  "bg-mekong-soft text-success",
] as const

export function initialsOf(name: string) {
  const words = name
    .replace(/^@/, "")
    .split(/[\s._-]+/)
    .filter(Boolean)
  const first = (w: string | undefined) => (w ? (Array.from(w)[0] ?? "") : "")
  return (first(words[0]) + (words.length > 1 ? first(words[words.length - 1]) : "")).toUpperCase()
}

function tintOf(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0
  return TINTS[h % TINTS.length]
}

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
  name,
  size = 40,
  ring = "none",
  online = false,
  className,
  priority,
}: {
  /** API avatarUrl (may be null) or a local path */
  src: string | null | undefined
  alt: string
  /** Display name (or username): without a photo the avatar shows its initials on a tint instead of a silhouette */
  name?: string | null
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
        ) : name?.trim() && initialsOf(name.trim()) ? (
          // No photo yet, but we know who it is: initials on their tint
          <span
            role={alt ? "img" : undefined}
            aria-label={alt || undefined}
            className={cn(
              "flex size-full items-center justify-center leading-none font-bold tracking-[-0.02em] select-none",
              tintOf(name.trim()),
            )}
            style={{ fontSize: Math.max(10, Math.round((size - pad * 2) * 0.38)) }}
          >
            <span aria-hidden="true">{initialsOf(name.trim())}</span>
          </span>
        ) : (
          // No photo and no name: neutral placeholder instead of a broken image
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
  names,
  size = 24,
  className,
}: {
  srcs: (string | null | undefined)[]
  /** Same order as `srcs`: people without a photo show their initials on their tint */
  names?: (string | null | undefined)[]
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
          ) : names?.[i]?.trim() && initialsOf(names[i]!.trim()) ? (
            <span
              className={cn(
                "flex size-full items-center justify-center leading-none font-bold tracking-[-0.02em] select-none",
                tintOf(names[i]!.trim()),
              )}
              style={{ fontSize: Math.max(8, Math.round(size * 0.38)) }}
            >
              {initialsOf(names[i]!.trim())}
            </span>
          ) : (
            <UserRound className="size-full p-[18%] text-faint" strokeWidth={1.6} />
          )}
        </span>
      ))}
    </span>
  )
}
