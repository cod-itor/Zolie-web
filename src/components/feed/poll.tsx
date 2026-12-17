"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

import { useAuthGate } from "@/components/guest/auth-gate"
import { votePoll } from "@/lib/api/mutations"
import { fullNumber } from "@/lib/format"
import type { Poll } from "@/types/api"

/** Poll options. Results stay hidden until you vote (Figma: Poll / Poll results). */
export function PollView({ postId, poll: initial }: { postId: string; poll: Poll }) {
  const [poll, setPoll] = useState(initial)
  const voted = poll.myVoteOptionId !== null
  const showResults = voted || !poll.hideResultsUntilVote
  const chosen = poll.options.find((o) => o.id === poll.myVoteOptionId)
  const gate = useAuthGate()

  function vote(optionId: string) {
    if (voted || gate({ action: "vote" })) return
    setPoll((p) => ({
      ...p,
      myVoteOptionId: optionId,
      totalVotes: p.totalVotes + 1,
      options: p.options.map((o) => (o.id === optionId ? { ...o, voteCount: o.voteCount + 1 } : o)),
    }))
    void votePoll(postId, optionId)
  }

  return (
    <div className="flex w-full flex-col gap-2 px-4">
      <ul className="flex flex-col gap-2" aria-label="Poll options">
        {poll.options.map((o) => {
          const pct = Math.round((o.voteCount / Math.max(1, poll.totalVotes)) * 100)
          const mine = o.id === poll.myVoteOptionId
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={voted}
                onClick={() => vote(o.id)}
                aria-pressed={mine}
                className={cn(
                  "relative flex h-11 w-full items-center gap-3 overflow-hidden rounded-[12px] px-3.5 text-left text-body-m transition-colors outline-none focus-visible:shadow-focus",
                  showResults
                    ? "bg-subtle"
                    : "border-[1.5px] border-line-default hover:border-primary hover:bg-brand-soft/40",
                )}
              >
                {showResults && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-[12px] transition-[width] duration-500 ease-out",
                      mine ? "bg-brand-soft-hover" : "bg-pressed",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                )}
                <span className="relative flex flex-1 items-center gap-3">
                  {!showResults && (
                    <span className="size-[18px] rounded-full border-[1.5px] border-line-strong" aria-hidden="true" />
                  )}
                  {mine && <Check className="size-4 text-on-soft" strokeWidth={2.5} />}
                  <span className={cn(mine ? "font-semibold text-on-soft" : "text-foreground")}>{o.text}</span>
                </span>
                {showResults && (
                  <span className={cn("relative text-label-m", mine ? "text-on-soft" : "text-muted-foreground")}>
                    {pct}%
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="text-caption text-faint">
        {fullNumber(poll.totalVotes)} votes · 2 days left ·{" "}
        {voted ? `you voted ${chosen?.text}` : "results after you vote"}
      </p>
    </div>
  )
}
