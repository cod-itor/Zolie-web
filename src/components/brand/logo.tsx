import Link from "next/link"
import { cn } from "@/lib/utils"

/** The Zolie "chat Z" mark — exported from the Logo component in Figma. */
export function LogoMark({ className, title = "Zolie" }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
      className={cn("size-9 shrink-0", className)}
    >
      <path
        d="M30 0H10C4.477 0 0 4.477 0 10v20c0 5.523 4.477 10 10 10h20c5.523 0 10-4.477 10-10V10C40 4.477 35.523 0 30 0Z"
        fill="#7B2FF2"
      />
      <path
        d="M9.99996 10.5H30C30.884 10.5 31.7319 10.8894 32.357 11.5826C32.9821 12.2758 33.3333 13.216 33.3333 14.1962V25.285C33.3333 25.7703 33.2471 26.251 33.0795 26.6995C32.912 27.1479 32.6665 27.5554 32.357 27.8986C32.0475 28.2418 31.68 28.5141 31.2756 28.6998C30.8712 28.8856 30.4377 28.9812 30 28.9812H18.6666L14 33.4167V28.9812H9.99996C9.56221 28.9812 9.12875 28.8856 8.72433 28.6998C8.31992 28.5141 7.95246 28.2418 7.64292 27.8986C7.33342 27.5554 7.08788 27.1479 6.92038 26.6995C6.75283 26.251 6.66663 25.7703 6.66663 25.285V14.1962C6.66663 13.216 7.01783 12.2758 7.64292 11.5826C8.26804 10.8894 9.11592 10.5 9.99996 10.5Z"
        fill="#fff"
      />
      <path
        d="M15.417 15.5h9.166l-9.166 8.333h9.166"
        stroke="#7B2FF2"
        strokeWidth={2.333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={32} cy={10} r={3.333} fill="#26DE69" stroke="#7B2FF2" strokeWidth={1.333} />
    </svg>
  )
}

export function Logo({
  className,
  markClassName,
  wordmarkClassName,
  href = "/",
}: {
  className?: string
  markClassName?: string
  wordmarkClassName?: string
  href?: string | null
}) {
  const content = (
    <>
      <LogoMark className={markClassName} title="" />
      <span className={cn("text-[28px] leading-9 font-bold tracking-[-0.04em] text-foreground", wordmarkClassName)}>
        zolie
      </span>
    </>
  )
  if (!href) return <span className={cn("inline-flex items-center gap-2.5", className)}>{content}</span>
  return (
    <Link href={href} aria-label="Zolie home" className={cn("inline-flex items-center gap-2.5 rounded-md", className)}>
      {content}
    </Link>
  )
}
