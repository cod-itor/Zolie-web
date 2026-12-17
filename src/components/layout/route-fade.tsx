"use client"

/**
 * Light route transition for the centre column only.
 *
 * When the top-level section changes (Home → Clips → Messages …), the new content fades in with a
 * 4 px rise over 140 ms using the Web Animations API — compositor-only (opacity + transform), no
 * remount, no page snapshot. The shell (sidebar, headers, right rail, bottom bar) never animates.
 * Moving inside a section (one chat to another, profile tabs) doesn't animate at all.
 * Respects prefers-reduced-motion.
 */
import { useLayoutEffect, useRef } from "react"
import { usePathname } from "next/navigation"

const section = (path: string) => path.split("/")[1] ?? ""

export function RouteFade({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const current = section(pathname)
  const previous = useRef(current)

  useLayoutEffect(() => {
    if (previous.current === current) return
    previous.current = current
    const el = ref.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    el.animate(
      [
        { opacity: 0, transform: "translateY(4px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 140, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    )
  }, [current])

  return <div ref={ref}>{children}</div>
}
