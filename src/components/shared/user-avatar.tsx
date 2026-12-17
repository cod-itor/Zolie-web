import Image from "next/image"
import { UserRound } from "lucide-react"
import { cn } from "@/lib/utils"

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
  src: string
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
  const dot = Math.max(10, Math.round(size * 0.26))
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
          <Image src={src} alt={alt} fill sizes={`${size * 2}px`} priority={priority} className="object-cover" />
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
          className="absolute right-[2%] bottom-[2%] rounded-full border-2 border-surface bg-online"
          style={{ width: dot, height: dot }}
        />
      )}
    </span>
  )
}

export function AvatarStack({ srcs, size = 24, className }: { srcs: string[]; size?: number; className?: string }) {
  return (
    <span className={cn("flex items-center", className)} aria-hidden="true">
      {srcs.map((s, i) => (
        <span
          key={s + i}
          className="relative overflow-hidden rounded-full border-2 border-surface bg-subtle"
          style={{ width: size, height: size, marginLeft: i === 0 ? 0 : -size * 0.3 }}
        >
          <Image src={s} alt="" fill sizes={`${size * 2}px`} className="object-cover" />
        </span>
      ))}
    </span>
  )
}
