"use client"

import { useEffect, useRef } from "react"

/**
 * Motion helpers for the auth brand panels (visual only):
 * - pointer parallax: writes --px / --py (-1…1) on the panel at most once per animation frame; cards move with
 *   `translate` at their own depth. Only for a fine pointer with hover (never on touch) and never with reduced motion.
 * - pauses the panel's loops while it is off screen (data-offscreen) or the tab is hidden (data-tab-hidden).
 */
export function useAuthMotion<T extends HTMLElement>({ parallax = false }: { parallax?: boolean } = {}) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const root = document.documentElement

    const onVisibility = () => root.toggleAttribute("data-tab-hidden", document.hidden)
    document.addEventListener("visibilitychange", onVisibility)
    onVisibility()

    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting))
    io.observe(el)

    const canParallax =
      parallax &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let rect: DOMRect | null = null
    let frame = 0
    let nx = 0
    let ny = 0
    const write = () => {
      frame = 0
      el.style.setProperty("--px", nx.toFixed(3))
      el.style.setProperty("--py", ny.toFixed(3))
    }
    const onEnter = () => {
      rect = el.getBoundingClientRect()
    }
    const onMove = (e: PointerEvent) => {
      if (!rect) rect = el.getBoundingClientRect()
      nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
      if (!frame) frame = requestAnimationFrame(write)
    }
    const onLeave = () => {
      nx = 0
      ny = 0
      rect = null
      if (!frame) frame = requestAnimationFrame(write)
    }
    if (canParallax) {
      el.addEventListener("pointerenter", onEnter)
      el.addEventListener("pointermove", onMove)
      el.addEventListener("pointerleave", onLeave)
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      root.removeAttribute("data-tab-hidden")
      io.disconnect()
      if (frame) cancelAnimationFrame(frame)
      el.removeEventListener("pointerenter", onEnter)
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerleave", onLeave)
    }
  }, [parallax])
  return ref
}
