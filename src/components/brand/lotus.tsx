import { cn } from "@/lib/utils"

/** Original lotus motif used on the landing page (drawn for Zolie, not traced). */
export function Lotus({ className, color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 40 28" fill="none" aria-hidden="true" className={cn("h-[0.7em] w-auto shrink-0", className)}>
      <path d="M20 2c4.5 6 4.5 13 0 22-4.5-9-4.5-16 0-22Z" fill={color} />
      <path d="M20 24C12 22.5 6.5 16.5 4 9.5 11 11 16 15.5 20 24Z" fill={color} fillOpacity={0.75} />
      <path d="M20 24c8-1.5 13.5-7.5 16-14.5C29 11 24 15.5 20 24Z" fill={color} fillOpacity={0.75} />
      <path d="M8 26h24" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </svg>
  )
}

/** Repeating lotus pattern as a CSS background (cheap — one tiny SVG). */
export function lotusPattern(color = "#ffffff", opacity = 0.07) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='104' viewBox='0 0 64 104'><g fill='${color}' fill-opacity='${opacity}'><path d='M32 6c3 4 3 9 0 15-3-6-3-11 0-15Z'/><path d='M32 21c-5.3-1-9-5-10.6-9.7 4.6 1 8 4 10.6 9.7Zm0 0c5.3-1 9-5 10.6-9.7-4.6 1-8 4-10.6 9.7Z'/><path d='M0 58c3 4 3 9 0 15-3-6-3-11 0-15Zm64 0c3 4 3 9 0 15-3-6-3-11 0-15Z'/><path d='M0 73c5.3-1 9-5 10.6-9.7C6 64.3 2.6 67.3 0 73Zm64 0c-5.3-1-9-5-10.6-9.7 4.6 1 8 4 10.6 9.7Z'/></g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function LotusBand({ className, color = "#F5A524" }: { className?: string; color?: string }) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='50' height='28' viewBox='0 0 50 28'><g transform='translate(5 0)'><path d='M20 2c4.5 6 4.5 13 0 22-4.5-9-4.5-16 0-22Z' fill='${color}'/><path d='M20 24C12 22.5 6.5 16.5 4 9.5 11 11 16 15.5 20 24Z' fill='${color}' fill-opacity='.75'/><path d='M20 24c8-1.5 13.5-7.5 16-14.5C29 11 24 15.5 20 24Z' fill='${color}' fill-opacity='.75'/><path d='M8 26h24' stroke='${color}' stroke-width='2' stroke-linecap='round'/></g></svg>`
  return (
    <div
      aria-hidden="true"
      className={cn("h-7 w-full bg-center bg-repeat-x opacity-35", className)}
      style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundSize: "50px 28px" }}
    />
  )
}
