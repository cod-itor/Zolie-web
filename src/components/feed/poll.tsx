"use client"

import { useEffect, useState } from "react"
import { Check } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useAuthGate } from "@/components/guest/auth-gate"
import { api, errorMessage, hasCode } from "@/lib/api"
import { fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { PollResponse, PostResponse } from "@/types/api"

import { applyVote, failSlowly, canVote, pollTimeLeft } from "./post-utils"

/**
 * Poll options with optimistic voting (POST /posts/{id}/poll/votes).
 * Results stay hidden until you vote when the author chose so (`resultsHidden`); multi-choice polls
 * accept a vote per option; ended polls show final results.
 */
export function PollView({ post, onChange }: { post: PostResponse; onChange: (poll: PollResponse) => void }) {
  const poll = post.poll!
  const { t, locale } = useLocale()
  const gate = useAuthGate()
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])

  const voted = poll.votedOptionIds.length > 0
  const showResults = voted || poll.ended || !poll.resultsHidden
  const left = now ? pollTimeLeft(poll, now) : null

  async function vote(optionId: string) {
    if (busy || !canVote(poll, optionId)) return
    if (gate({ action: "vote", name: post.author.displayName.split(" ")[0] })) return
    const before = poll
    setBusy(true)
    onChange(applyVote(poll, optionId))
    try {
      onChange(await failSlowly(() => api.posts.vote(post.id, optionId)))
    } catch (e) {
      onChange(hasCode(e, "POLL_ENDED") ? { ...before, ended: true } : before)
      if (hasCode(e, "POLL_ENDED")) {
        toast(t({ en: "This poll has ended", km: "ការស្ទង់មតិនេះបានបញ្ចប់ហើយ" }))
      } else if (hasCode(e, "ALREADY_VOTED")) {
        toast(t({ en: "You already voted", km: "អ្នកបានបោះឆ្នោតរួចហើយ" }))
      } else if (!hasCode(e, "SESSION_ENDED", "ACCOUNT_SUSPENDED")) {
        toast.error(t({ en: "Couldn’t count your vote", km: "មិនអាចរាប់សំឡេងឆ្នោតរបស់អ្នកបានទេ" }), {
          description: errorMessage(e, locale),
        })
      }
    } finally {
      setBusy(false)
    }
  }

  const chosen = poll.options.filter((o) => poll.votedOptionIds.includes(o.id)).map((o) => o.text)

  return (
    <div className="flex w-full flex-col gap-2 px-4">
      <ul className="flex flex-col gap-2" aria-label={t({ en: "Poll options", km: "ជម្រើស" })}>
        {poll.options.map((o) => {
          const mine = poll.votedOptionIds.includes(o.id)
          const open = canVote(poll, o.id)
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={!open || busy}
                onClick={() => vote(o.id)}
                aria-pressed={mine}
                className={cn(
                  "relative flex min-h-11 w-full press items-center gap-3 overflow-hidden rounded-[12px] px-3.5 py-2 text-left text-body-m transition-colors duration-micro outline-none focus-visible:shadow-focus disabled:cursor-default",
                  showResults
                    ? "bg-subtle"
                    : "border-[1.5px] border-line-default hover:border-primary hover:bg-brand-soft/40",
                  showResults && open && "hover:bg-pressed",
                )}
              >
                {showResults && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      // full-width bar scaled from the left: the fill animates on the compositor, not via width
                      "absolute inset-0 origin-left transition-transform duration-large ease-enter",
                      mine ? "bg-brand-soft-hover" : "bg-pressed",
                    )}
                    style={{ transform: `scaleX(${Math.max(0, Math.min(100, o.percent)) / 100})` }}
                  />
                )}
                <span className="relative flex min-w-0 flex-1 items-center gap-3">
                  {!showResults && (
                    <span
                      className={cn(
                        "size-[18px] shrink-0 border-[1.5px] border-line-strong",
                        poll.allowMultiple ? "rounded-[5px]" : "rounded-full",
                      )}
                      aria-hidden="true"
                    />
                  )}
                  {mine && <Check className="size-4 shrink-0 animate-pop text-on-soft" strokeWidth={2.5} />}
                  <span className={cn("break-words", mine ? "font-semibold text-on-soft" : "text-foreground")}>
                    {o.text}
                  </span>
                </span>
                {showResults && (
                  <span
                    className={cn(
                      "relative text-label-m tabular-nums",
                      mine ? "text-on-soft" : "text-muted-foreground",
                    )}
                  >
                    {o.percent}%
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <p lang={locale} className="text-caption text-faint">
        {t({
          en: `${fullNumber(poll.totalVotes)} ${poll.totalVotes === 1 ? "vote" : "votes"}`,
          km: `${fullNumber(poll.totalVotes)} សំឡេង`,
        })}
        {left ? ` · ${t(left)}` : ""}
        {poll.allowMultiple && !poll.ended ? ` · ${t({ en: "pick any", km: "ជ្រើសបានច្រើន" })}` : ""}
        {" · "}
        {voted
          ? t({ en: `you voted ${chosen.join(", ")}`, km: `អ្នកបានជ្រើស ${chosen.join(", ")}` })
          : poll.resultsHidden && !poll.ended
            ? t({ en: "results after you vote", km: "លទ្ធផលបង្ហាញក្រោយពេលអ្នកបោះឆ្នោត" })
            : poll.ended
              ? t({ en: "voting closed", km: "បិទការបោះឆ្នោត" })
              : t({ en: "tap to vote", km: "ចុចដើម្បីបោះឆ្នោត" })}
      </p>
    </div>
  )
}
