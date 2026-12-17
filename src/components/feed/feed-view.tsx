"use client"

import { useState } from "react"
import { ArrowUp, Compass, UserPlus } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

import { useAuthGate } from "@/components/guest/auth-gate"
import { EmptyState } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"
import type { PostResponse } from "@/types/api"

import { PostCard } from "./post-card"

const TABS = [
  { id: "for-you", label: "For you" },
  { id: "following", label: "Following" },
  { id: "nearby", label: "Nearby" },
] as const

/** Feed tabs + list of post cards (Figma: Feed tabs, Post cards). */
export function FeedView({ posts, storyAuthors = [] }: { posts: PostResponse[]; storyAuthors?: string[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("for-you")
  const [showNew, setShowNew] = useState(true)
  const gate = useAuthGate()
  const list =
    tab === "following"
      ? posts.filter((p) => p.author.username !== "chanthy.eats")
      : tab === "nearby"
        ? posts.filter((p) => p.location?.nameEn === "Phnom Penh" || p.author.username === "sreypich.k")
        : posts

  return (
    <>
      <div className="flex items-center gap-1.5">
        <div role="tablist" aria-label="Feed" className="flex gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => (t.id === "following" && gate({ action: "more" })) || setTab(t.id)}
              className={cn(
                "h-9 rounded-full px-4 text-label-m transition-colors outline-none focus-visible:shadow-focus",
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-subtle hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        {showNew && (
          <button
            type="button"
            onClick={() => {
              setShowNew(false)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className="hidden h-7 items-center gap-1.5 rounded-full bg-brand-soft px-3 text-label-s text-on-soft outline-none focus-visible:shadow-focus sm:inline-flex"
          >
            <ArrowUp className="size-3.5" /> 6 new posts
          </button>
        )}
      </div>

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === tab)?.label} className="flex flex-col gap-5">
        {list.length === 0 ? (
          <FeedEmpty />
        ) : (
          list.map((p, i) => (
            <PostCard key={p.id} post={p} priority={i === 0} storyRing={storyAuthors.includes(p.author.username)} />
          ))
        )}
      </div>
    </>
  )
}

export function FeedEmpty() {
  return (
    <div className="rounded-[24px] border border-line bg-surface">
      <EmptyState
        icon={<Compass />}
        title="Your feed is quiet for now"
        description="Follow a few people or pick interests and we’ll fill this with posts from around Cambodia."
        action={
          <>
            <Button asChild>
              <Link href="/search?tab=people">
                <UserPlus /> Find people
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/signup/interests">Pick interests</Link>
            </Button>
          </>
        }
      />
    </div>
  )
}
