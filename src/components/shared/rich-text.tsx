import Link from "next/link"
import { cn } from "@/lib/utils"

import { hasKhmer } from "@/lib/format"

/**
 * Renders user text: #hashtags and @mentions become links, and Khmer text
 * gets the Khmer font + taller line height so nothing is clipped.
 */
export function RichText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(#[\p{L}\p{M}\p{N}_]+|@[a-z0-9._]+)/giu)
  const km = hasKhmer(text)
  return (
    <p lang={km ? "km" : undefined} className={cn("break-words", km ? "font-khmer text-km-body" : "", className)}>
      {parts.map((part, i) => {
        if (part.startsWith("#") && part.length > 1)
          return (
            <Link
              key={i}
              href={`/tag/${encodeURIComponent(part.slice(1))}`}
              className="text-brand-text hover:underline"
            >
              {part}
            </Link>
          )
        if (part.startsWith("@") && part.length > 1)
          return (
            <Link key={i} href={`/u/${part.slice(1)}`} className="font-semibold text-brand-text hover:underline">
              {part}
            </Link>
          )
        return <span key={i}>{part}</span>
      })}
    </p>
  )
}
