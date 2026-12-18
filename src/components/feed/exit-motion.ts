/**
 * Exit motion for list rows (a removed post, a deleted comment): opacity + a slight scale only, so it runs on the
 * compositor (no height/grid-rows animation → no layout per frame). Uses the Web Animations API so it overrides a
 * row's finished entrance animation (those fill `both`, which a class-based transition can't beat).
 * Returns the Animation (cancel() restores the row) or null when there's no element.
 */
export function animateOut(el: HTMLElement | null, ms = 220): Animation | null {
  if (!el || typeof el.animate !== "function") return null
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  return el.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "scale(0.97)" },
    ],
    { duration: reduce ? 1 : ms, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
  )
}

/** Exit duration for removed rows (callers remove the row from the list after this). */
export const EXIT_MS = 220
