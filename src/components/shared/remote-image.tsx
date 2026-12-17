"use client"

/**
 * Image for API media (presigned URLs on zolie-files.ditarector.tech that expire after an hour)
 * and for local demo photos.
 *
 * - Progressive: a soft placeholder until the image has decoded, then a quick fade-in.
 * - Lazy by default; pass `priority` for the first visible images (LCP).
 * - Expired URL: `onExpired` is called once when loading fails, so the owner can refetch
 *   (e.g. mutate the post's SWR key) and pass a fresh `src`. Until then a neutral tile is shown.
 * - Remote presigned URLs skip the Next optimizer (`unoptimized`): every signature is a new URL,
 *   so optimizing them would only fill the image cache.
 */
import { useState } from "react"
import Image, { type ImageProps } from "next/image"
import { ImageOff } from "lucide-react"
import { isRemote } from "@/lib/media"
import { cn } from "@/lib/utils"

export { isRemote }

export function RemoteImage({
  src,
  alt,
  className,
  onExpired,
  placeholderClassName,
  priority,
  ...rest
}: Omit<ImageProps, "src" | "alt"> & {
  src: string | null | undefined
  alt: string
  onExpired?: () => void
  placeholderClassName?: string
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const loaded = !!src && loadedSrc === src
  const failed = !!src && failedSrc === src

  if (!src || failed) {
    return (
      <span
        role="img"
        aria-label={alt || undefined}
        className={cn("flex size-full items-center justify-center bg-subtle text-faint", placeholderClassName)}
        style={rest.fill ? { position: "absolute", inset: 0 } : undefined}
      >
        <ImageOff className="size-6" aria-hidden="true" />
      </span>
    )
  }

  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className={cn("shimmer absolute inset-0 bg-subtle", placeholderClassName)}
          style={rest.fill ? undefined : { position: "absolute", inset: 0 }}
        />
      )}
      <Image
        src={src}
        alt={alt}
        unoptimized={isRemote(src)}
        // Next 16 deprecated `priority`: above-the-fold images load eagerly with high fetch priority
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        onLoad={() => setLoadedSrc(src)}
        onError={() => {
          setFailedSrc(src)
          onExpired?.()
        }}
        className={cn(
          "transition-opacity duration-standard ease-enter",
          loaded ? "opacity-100" : "opacity-0",
          className,
        )}
        {...rest}
      />
    </>
  )
}
