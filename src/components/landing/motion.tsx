"use client"

import { useEffect, useState } from "react"
import { Pause, Play } from "lucide-react"
import { cn } from "@/lib/utils"

import s from "./landing.module.css"
import { T } from "./t"

/**
 * The only JavaScript behind the landing animations (< 1 KB):
 * 1. pauses looping animations in sections that are off screen ([data-loop-scope] → data-offscreen),
 * 2. pauses everything while the tab is hidden,
 * 3. where CSS scroll-driven animations are missing (e.g. Firefox), reveals sections with an IntersectionObserver,
 * 4. tilts the hero phone toward a mouse/trackpad pointer ([data-tilt] → --rx/--ry/--gx/--gy).
 */
export function LandingMotion() {
  useEffect(() => {
    const root = document.documentElement
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // 1. Off-screen sections: pause their loops
    const scopes = document.querySelectorAll<HTMLElement>("[data-loop-scope]")
    const loopIO = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.toggleAttribute("data-offscreen", !e.isIntersecting)
      },
      { rootMargin: "120px 0px" },
    )
    scopes.forEach((el) => loopIO.observe(el))

    // 2. Hidden tab
    const onVisibility = () => root.toggleAttribute("data-tab-hidden", document.hidden)
    document.addEventListener("visibilitychange", onVisibility)
    onVisibility()

    // 3. Reveal fallback
    let revealIO: IntersectionObserver | null = null
    const supportsTimeline = typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()")
    if (!supportsTimeline && !reduced) {
      const items = document.querySelectorAll<HTMLElement>(`.${CSS.escape(s.reveal)}, .${CSS.escape(s.revealScale)}`)
      const vh = window.innerHeight
      // Anything already on screen stays visible (no flash), the rest waits for the observer.
      items.forEach((el) => {
        if (el.getBoundingClientRect().top < vh) el.setAttribute("data-shown", "")
      })
      root.setAttribute("data-io-reveal", "")
      revealIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            e.target.setAttribute("data-shown", "")
            revealIO?.unobserve(e.target)
          }
        },
        { rootMargin: "0px 0px -12% 0px" },
      )
      items.forEach((el) => {
        if (!el.hasAttribute("data-shown")) revealIO?.observe(el)
      })
    }

    // 4. Phone tilt + glare: mouse/trackpad only, never with reduced motion; at most one style write per frame
    const untilt: (() => void)[] = []
    if (!reduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
        let rect: DOMRect | null = null
        let frame = 0
        let x = 0
        let y = 0
        const write = () => {
          frame = 0
          if (!rect) return
          const nx = x / rect.width - 0.5
          const ny = y / rect.height - 0.5
          el.style.setProperty("--ry", `${(nx * 14).toFixed(2)}deg`)
          el.style.setProperty("--rx", `${(-ny * 10).toFixed(2)}deg`)
          // the glare lives inside the screen, which sits 10px in from the frame
          el.style.setProperty("--gx", `${Math.round(x - 10)}px`)
          el.style.setProperty("--gy", `${Math.round(y - 10)}px`)
        }
        const enter = () => {
          rect = el.getBoundingClientRect()
          el.setAttribute("data-active", "")
        }
        const move = (e: PointerEvent) => {
          if (!rect) rect = el.getBoundingClientRect()
          x = e.clientX - rect.left
          y = e.clientY - rect.top
          if (!frame) frame = requestAnimationFrame(write)
        }
        const leave = () => {
          rect = null
          el.removeAttribute("data-active")
          el.style.setProperty("--rx", "0deg")
          el.style.setProperty("--ry", "0deg")
        }
        const onScroll = () => {
          rect = null
        }
        el.addEventListener("pointerenter", enter)
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerleave", leave)
        window.addEventListener("scroll", onScroll, { passive: true })
        untilt.push(() => {
          if (frame) cancelAnimationFrame(frame)
          el.removeEventListener("pointerenter", enter)
          el.removeEventListener("pointermove", move)
          el.removeEventListener("pointerleave", leave)
          window.removeEventListener("scroll", onScroll)
        })
      })
    }

    return () => {
      untilt.forEach((f) => f())
      loopIO.disconnect()
      revealIO?.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      root.removeAttribute("data-tab-hidden")
      root.removeAttribute("data-io-reveal")
    }
  }, [])
  return null
}

/** Pause / play every looping animation on the page (WCAG 2.2.2). */
export function MotionToggle({ className }: { className?: string }) {
  const [paused, setPaused] = useState(false)
  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={() => {
        const next = !paused
        setPaused(next)
        document.querySelector("[data-landing]")?.toggleAttribute("data-paused", next)
      }}
      className={cn(
        "flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-colors outline-none hover:bg-white/20 hover:text-white focus-visible:shadow-focus motion-reduce:hidden md:size-9",
        className,
      )}
    >
      {paused ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
      <span className="sr-only">
        {paused ? <T en="Play animations" km="ចាក់ចលនាវិញ" /> : <T en="Pause animations" km="ផ្អាកចលនា" />}
      </span>
    </button>
  )
}
