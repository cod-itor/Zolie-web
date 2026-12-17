import Link from "next/link"
import { Heart, SlidersHorizontal } from "lucide-react"

import { CountBadge } from "@/components/shared/bits"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "picks", label: "Today’s picks", href: "/sneh" },
  { id: "likes", label: "Likes you", href: "/sneh/likes", count: 4 },
  { id: "matches", label: "Matches", href: "/sneh/matches", count: 2 },
  { id: "profile", label: "My dating profile", href: "/sneh/profile" },
] as const

/** Sneh title + section tabs (Figma: Sneh · header). */
export function SnehHeader({ active }: { active: (typeof TABS)[number]["id"] }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-[14px] bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)] text-white shadow-brand">
          <Heart className="size-6 fill-current" />
        </span>
        <div className="mr-auto">
          <h1 className="flex items-center gap-2 text-h2">
            Sneh{" "}
            <span lang="km" className="font-khmer text-km-title font-normal text-muted-foreground">
              ស្នេហ៍
            </span>
            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-label-s text-danger">18+</span>
          </h1>
          <p className="text-body-s text-muted-foreground">Dating, kept separate from your main profile</p>
        </div>
        <Link
          href="/sneh/setup?step=3"
          aria-label="Preferences"
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle"
        >
          <SlidersHorizontal className="size-5" />
        </Link>
      </div>
      <nav aria-label="Sneh" className="-mx-4 mt-5 scrollbar-none flex gap-1.5 overflow-x-auto px-4">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={active === t.id ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-label-l outline-none focus-visible:shadow-focus",
              active === t.id ? "bg-primary text-white" : "text-muted-foreground hover:bg-subtle hover:text-foreground",
            )}
          >
            {t.label}
            {"count" in t && <CountBadge count={t.count} className="h-[18px] min-w-[18px] px-1 text-[11px]" />}
          </Link>
        ))}
      </nav>
    </>
  )
}
