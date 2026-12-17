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
 * 3. where CSS scroll-driven animations are missing (e.g. Firefox), reveals sections with an IntersectionObserver.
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

    return () => {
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
