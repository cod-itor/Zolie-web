"use client"

import { useLayoutEffect, useRef } from "react"

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * FLIP reordering for a list: rows that move (e.g. a chat bumped to the top by a new message)
 * glide to their new place with a transform-only animation. Attach `register(id)` as each row's ref.
 */
export function useFlip(order: string) {
  const els = useRef(new Map<string, HTMLElement>())
  const last = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    const reduce = prefersReducedMotion()
    const next = new Map<string, number>()
    els.current.forEach((el, id) => {
      // offsetTop: position inside the list, unaffected by scrolling between renders
      const top = el.offsetTop
      next.set(id, top)
      const before = last.current.get(id)
      if (reduce || before === undefined) return
      const dy = before - top
      if (Math.abs(dy) < 1) return
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
        duration: 320,
        easing: "cubic-bezier(0.2, 0, 0, 1)",
      })
    })
    last.current = next
  }, [order])

  return (id: string) => (el: HTMLElement | null) => {
    if (el) els.current.set(id, el)
    else els.current.delete(id)
  }
}
