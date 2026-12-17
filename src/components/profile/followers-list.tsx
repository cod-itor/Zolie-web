"use client"

import { useState } from "react"
import Link from "next/link"
import { Search } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { UserSummary } from "@/types/api"

import { FollowButton } from "./follow-button"

/** Followers & following (Figma: Followers & following). */
export function FollowersList({
  people,
  username,
}: {
  people: (UserSummary & { followsBack: boolean })[]
  username: string
}) {
  const [tab, setTab] = useState<"followers" | "following">("followers")
  const [q, setQ] = useState("")
  const list = (tab === "followers" ? people : people.filter((p) => p.followsBack)).filter((p) =>
    `${p.displayName} ${p.username}`.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <section className="rounded-[28px] border border-line bg-surface p-5">
      <h1 className="mb-4 hidden text-title-l md:block">@{username}</h1>
      <div role="tablist" className="grid grid-cols-2 border-b border-line">
        {(["followers", "following"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              "-mb-px h-11 border-b-2 text-title-s capitalize",
              tab === t ? "border-primary" : "border-transparent text-muted-foreground",
            )}
          >
            {t === "followers" ? "1,204 followers" : "386 following"}
          </button>
        ))}
      </div>
      <label className="mt-4 flex h-11 items-center gap-2.5 rounded-full border border-line bg-subtle px-4 focus-within:border-primary focus-within:shadow-focus">
        <Search className="size-5 text-muted-foreground" />
        <span className="sr-only">Search</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search"
          className="min-w-0 flex-1 bg-transparent text-body-m outline-none"
        />
      </label>
      <ul className="mt-3 flex flex-col">
        {list.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5">
            <Link href={`/u/${p.username}`}>
              <UserAvatar src={p.avatarUrl} alt="" size={44} />
            </Link>
            <span className="min-w-0 flex-1">
              <Link href={`/u/${p.username}`} className="block truncate text-title-s hover:underline">
                {p.displayName}
              </Link>
              <span className="block truncate text-caption text-faint">@{p.username}</span>
            </span>
            {tab === "followers" ? (
              p.followsBack ? (
                <Button variant="outline" size="sm">
                  Remove
                </Button>
              ) : (
                <FollowButton userId={p.id} name={p.displayName} followsMe size="sm" />
              )
            ) : (
              <FollowButton userId={p.id} name={p.displayName} initial size="sm" />
            )}
          </li>
        ))}
        {list.length === 0 && (
          <li className="py-8 text-center text-body-m text-muted-foreground">No one matches “{q}”.</li>
        )}
      </ul>
    </section>
  )
}
