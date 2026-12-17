import Link from "next/link"
import { cn } from "@/lib/utils"

import { hasKhmer } from "@/lib/format"

/**
 * Renders user text: #hashtags and @mentions become links, and Khmer text
 * gets the Khmer font + taller line height so nothing is clipped.
 */
export function RichText({
  text,
  className,
  linkClassName,
  as: Tag = "p",
}: {
  text: string
  className?: string
  /** Override the link style (e.g. white + underline on coloured text-post backgrounds) */
  linkClassName?: string
  as?: "p" | "span" | "div"
}) {
  const parts = text.split(/(#[\p{L}\p{M}\p{N}_]+|@[a-z0-9._]+)/giu)
  const km = hasKhmer(text)
  return (
    <Tag lang={km ? "km" : undefined} className={cn("break-words", km ? "font-khmer text-km-body" : "", className)}>
      {parts.map((part, i) => {
        if (part.startsWith("#") && part.length > 1)
          return (
            <Link
              key={i}
              href={`/tag/${encodeURIComponent(part.slice(1))}`}
              className={cn("text-brand-text hover:underline", linkClassName)}
            >
              {part}
            </Link>
          )
        if (part.startsWith("@") && part.length > 1)
          return (
            <Link
              key={i}
              href={`/u/${part.slice(1).toLowerCase()}`}
              className={cn("font-semibold text-brand-text hover:underline", linkClassName)}
            >
              {part}
            </Link>
          )
        return <span key={i}>{part}</span>
      })}
    </Tag>
  )
}
