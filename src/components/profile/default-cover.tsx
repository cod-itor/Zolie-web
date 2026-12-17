/**
 * Default profile cover: a calm brand-soft wash with a faint lotus pattern (inline SVG, follows the theme
 * through currentColor). Sunrise stays reserved for brand moments.
 */
import { cn } from "@/lib/utils"

export function DefaultCover({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn("absolute inset-0 block bg-brand-soft text-brand-text", className)}>
      <svg className="absolute inset-0 size-full opacity-[0.09] dark:opacity-[0.14]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="zolie-lotus" width="72" height="64" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" transform="translate(36 40)">
              <path d="M0 -22 C 7 -14 7 -6 0 0 C -7 -6 -7 -14 0 -22 Z" />
              <path d="M0 0 C 4 -10 12 -15 19 -15 C 17 -7 10 -1 0 0 Z" />
              <path d="M0 0 C -4 -10 -12 -15 -19 -15 C -17 -7 -10 -1 0 0 Z" />
              <path d="M-14 4 C -6 7 6 7 14 4" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#zolie-lotus)" />
      </svg>
    </span>
  )
}
