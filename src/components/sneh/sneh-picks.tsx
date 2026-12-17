"use client"

/**
 * Today’s picks: GET /dating/discovery (picksLeft, nextPicksAt, reasons location_required /
 * no_matches_in_range / daily_limit_reached). Like → POST /dating/likes, pass → POST /dating/passes,
 * intro → POST /dating/intros. The card flings away (transform/opacity only; instant under reduced
 * motion), the next one steps forward; the decision is sent at the same time and rolled back on failure.
 * Keyboard: ← pass, → like, I intro. Drag the card sideways to decide too.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Clock, Heart, MessageSquareText, SearchX, SlidersHorizontal, X } from "lucide-react"
import { toast } from "sonner"

import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingCardResponse, DiscoveryResponse } from "@/types/api"

import { SnehCard, SnehCardSkeleton } from "./sneh-card"
import { DAILY_PICKS, picksLeftNow, remainingCards, snehKeys, untilLabel } from "./sneh-data"
import { IntroDialog, LocationPrompt, MatchDialog, type IntroOutcome } from "./sneh-dialogs"

const FLING_MS = 300
const SWIPE_PX = 110

const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

export function SnehPicks() {
  const { t, locale } = useLocale()
  const { mutate: mutateKey } = useSWRConfig()
  const discovery = useApi(snehKeys.discovery, () => api.dating.discovery(10), {
    // Never reshuffle the stack under someone’s finger
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: true,
  })
  const data = discovery.data
  const [acted, setActed] = useState<Set<string>>(new Set())
  const [used, setUsed] = useState(0)
  const [leaving, setLeaving] = useState<{ id: string; dir: 1 | -1 } | null>(null)
  const [introFor, setIntroFor] = useState<DatingCardResponse | null>(null)
  const [match, setMatch] = useState<{ card: DatingCardResponse; conversationId: string | null } | null>(null)
  const reduced = useReducedMotion()
  const [now, setNow] = useState(() => Date.now())

  const cards = remainingCards(data, acted)
  const top = cards[0]
  const picksLeft = picksLeftNow(data, used)

  const reload = useCallback(async () => {
    await discovery.mutate()
    setUsed(0)
  }, [discovery])

  // When the last card of this batch is decided and picks are left today → ask for the next cards
  const latestStack = useRef({ cards, picksLeft })
  useEffect(() => {
    latestStack.current = { cards, picksLeft }
  })
  const refillAfter = useCallback(
    (decidedId: string) => {
      const { cards: now, picksLeft: left } = latestStack.current
      if (now.every((c) => c.userId === decidedId) && left > 0) void reload()
    },
    [reload],
  )
  const outOfCards = !!data && data.items.length > 0 && cards.length === 0 && picksLeft > 0

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])

  const remove = useCallback((id: string) => {
    setActed((s) => new Set(s).add(id))
    setUsed((n) => n + 1)
  }, [])
  const restore = useCallback((id: string) => {
    setActed((s) => {
      const next = new Set(s)
      next.delete(id)
      return next
    })
    setUsed((n) => Math.max(0, n - 1))
  }, [])

  const decide = useCallback(
    async (card: DatingCardResponse, kind: "like" | "pass") => {
      if (leaving) return
      const request = kind === "like" ? api.dating.like(card.userId) : api.dating.pass(card.userId)
      setLeaving({ id: card.userId, dir: kind === "like" ? 1 : -1 })
      await new Promise((r) => setTimeout(r, reduced ? 0 : FLING_MS))
      remove(card.userId)
      setLeaving(null)
      try {
        const res = await request
        refillAfter(card.userId)
        if (res && res.matched) setMatch({ card, conversationId: res.conversationId })
        if (res?.matched) {
          void mutateKey(snehKeys.matches)
          void mutateKey(snehKeys.likesCount)
        }
      } catch (e) {
        if (hasCode(e, "ALREADY_ACTED")) {
          refillAfter(card.userId)
          return
        }
        if (hasCode(e, "DAILY_PICKS_USED")) {
          void reload()
          return
        }
        restore(card.userId)
        toast.error(
          kind === "like"
            ? t({ en: `Couldn’t like ${card.displayName}`, km: `មិនអាចចូលចិត្ត ${card.displayName} បានទេ` })
            : t({ en: "Couldn’t pass", km: "មិនអាចរំលងបានទេ" }),
          { description: errorMessage(e, locale) },
        )
      }
    },
    [leaving, locale, mutateKey, reduced, refillAfter, reload, remove, restore, t],
  )

  function introSent(card: DatingCardResponse, outcome: IntroOutcome) {
    setIntroFor(null)
    remove(card.userId)
    refillAfter(card.userId)
    if ("result" in outcome) {
      if (outcome.result.matched) {
        setMatch({ card, conversationId: outcome.result.conversationId })
        void mutateKey(snehKeys.matches)
      } else {
        toast.success(t({ en: `Intro sent to ${card.displayName}`, km: `បានផ្ញើការណែនាំទៅ ${card.displayName}` }), {
          description: t({ en: "If they like you back, you’ll match.", km: "ប្រសិនបើពួកគេចូលចិត្តអ្នកវិញ អ្នកនឹងត្រូវគ្នា។" }),
        })
      }
    }
  }

  // Keyboard: ← pass, → like, I intro
  const latest = useRef({ top, decide, busy: !!introFor || !!match })
  useEffect(() => {
    latest.current = { top, decide, busy: !!introFor || !!match }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { top: card, decide: act, busy } = latest.current
      const el = e.target as HTMLElement
      if (
        !card ||
        busy ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        el.closest("input,textarea,select,[contenteditable=true],[role=dialog]")
      )
        return
      if (e.key === "ArrowLeft") {
        e.preventDefault()
        void act(card, "pass")
      } else if (e.key === "ArrowRight") {
        e.preventDefault()
        void act(card, "like")
      } else if (e.key.toLowerCase() === "i") {
        e.preventDefault()
        setIntroFor(card)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  if (!data) {
    if (discovery.error) {
      return <InlineError className="mt-5" error={discovery.error} onRetry={() => void discovery.mutate()} />
    }
    return (
      <div className="mt-5 flex flex-col items-center gap-5">
        <div className="h-[62px] w-full rounded-[20px] bg-subtle" />
        <SnehCardSkeleton />
      </div>
    )
  }

  const next = untilLabel(data.nextPicksAt, now)
  const reason: DiscoveryResponse["reason"] =
    data.reason ?? (picksLeft === 0 && cards.length === 0 ? "daily_limit_reached" : null)

  return (
    <>
      <PicksBar picksLeft={picksLeft} next={next ? t(next) : null} />

      {reason === "location_required" ? (
        <LocationPrompt onDone={() => void reload()} />
      ) : reason === "daily_limit_reached" || (cards.length === 0 && picksLeft === 0) ? (
        <DoneForToday next={next ? t(next) : null} />
      ) : reason === "no_matches_in_range" || (cards.length === 0 && !outOfCards) ? (
        <NoMatches />
      ) : !top ? (
        <div className="mt-5 flex justify-center">
          <SnehCardSkeleton />
        </div>
      ) : (
        <div className="mt-5 flex flex-col items-center">
          <div className="grid w-full max-w-[460px] justify-items-center">
            {cards
              .slice(0, 2)
              .reverse()
              .map((card) => (
                <SwipeCard
                  key={card.userId}
                  card={card}
                  isTop={card.userId === top.userId}
                  leaving={leaving?.id === card.userId ? leaving.dir : null}
                  reduced={reduced}
                  onPass={() => void decide(card, "pass")}
                  onLike={() => void decide(card, "like")}
                  onIntro={() => setIntroFor(card)}
                  onExpired={() => void discovery.mutate()}
                />
              ))}
          </div>
          <p className="mt-4 hidden items-center gap-4 text-caption text-faint md:flex" aria-hidden="true">
            <Kbd k="←" label={t({ en: "Pass", km: "រំលង" })} />
            <Kbd k="I" label={t({ en: "Intro", km: "ណែនាំ" })} />
            <Kbd k="→" label={t({ en: "Like", km: "ចូលចិត្ត" })} />
          </p>
        </div>
      )}

      <IntroDialog card={introFor} open={!!introFor} onOpenChange={(o) => !o && setIntroFor(null)} onSent={introSent} />
      <MatchDialog match={match} onClose={() => setMatch(null)} />
    </>
  )
}

function Kbd({ k, label }: { k: string; label: string }) {
  const { locale } = useLocale()
  return (
    <span lang={locale} className="flex items-center gap-1.5">
      <kbd className="rounded-md border border-line-default bg-surface px-1.5">{k}</kbd> {label}
    </span>
  )
}

function PicksBar({ picksLeft, next }: { picksLeft: number; next: string | null }) {
  const { t, locale } = useLocale()
  const usedToday = DAILY_PICKS - Math.min(DAILY_PICKS, picksLeft)
  return (
    <div className="mt-5 flex items-center gap-4 rounded-[20px] border border-line bg-surface px-4 py-3">
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: DAILY_PICKS }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-6 origin-left rounded-full transition-colors duration-standard",
              i < usedToday ? "bg-pink" : "bg-subtle",
            )}
          />
        ))}
      </div>
      <p lang={locale} className="flex-1 text-body-s text-muted-foreground" aria-live="polite">
        {picksLeft > 0
          ? t({
              en: `${picksLeft} of ${DAILY_PICKS} picks left today`,
              km: `នៅសល់ ${picksLeft} ក្នុងចំណោម ${DAILY_PICKS} ថ្ងៃនេះ`,
            })
          : next
            ? t({ en: `New picks in ${next}`, km: `ការជ្រើសរើសថ្មីក្នុង ${next}` })
            : t({ en: "That’s all for today", km: "អស់ហើយសម្រាប់ថ្ងៃនេះ" })}
      </p>
    </div>
  )
}

/** One card in the stack: drag to decide, flings out when decided, steps forward when it becomes the top. */
function SwipeCard({
  card,
  isTop,
  leaving,
  reduced,
  onPass,
  onLike,
  onIntro,
  onExpired,
}: {
  card: DatingCardResponse
  isTop: boolean
  leaving: 1 | -1 | null
  reduced: boolean
  onPass: () => void
  onLike: () => void
  onIntro: () => void
  onExpired: () => void
}) {
  const { t } = useLocale()
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; id: number } | null>(null)
  const moved = useRef(false)

  const style: React.CSSProperties = leaving
    ? {
        transform: `translateX(${leaving * 130}%) rotate(${leaving * 16}deg)`,
        opacity: 0,
        transition: reduced
          ? "none"
          : `transform ${FLING_MS}ms var(--ease-exit), opacity ${FLING_MS}ms var(--ease-exit)`,
      }
    : isTop
      ? {
          transform: dx ? `translateX(${dx}px) rotate(${dx / 18}deg)` : undefined,
          transition: dragging ? "none" : "transform var(--motion-large) var(--ease-spring)",
        }
      : {
          transform: "translateY(14px) scale(0.95)",
          opacity: 0.6,
          transition: "transform var(--motion-large) var(--ease-enter), opacity var(--motion-large) var(--ease-enter)",
        }
  const like = Math.max(0, Math.min(1, dx / SWIPE_PX))
  const nope = Math.max(0, Math.min(1, -dx / SWIPE_PX))

  return (
    <div
      className={cn(
        "relative w-full will-change-transform [grid-area:1/1]",
        isTop ? "z-10 touch-pan-y" : "pointer-events-none z-0",
        isTop && !leaving && "cursor-grab active:cursor-grabbing",
      )}
      style={style}
      aria-hidden={!isTop}
      inert={!isTop}
      onPointerDown={(e) => {
        if (!isTop || leaving || e.button !== 0) return
        start.current = { x: e.clientX, id: e.pointerId }
        moved.current = false
      }}
      onPointerMove={(e) => {
        if (!start.current || start.current.id !== e.pointerId) return
        const d = e.clientX - start.current.x
        if (!moved.current && Math.abs(d) < 8) return
        if (!moved.current) {
          moved.current = true
          setDragging(true)
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        }
        setDx(d)
      }}
      onPointerUp={() => {
        if (!start.current) return
        start.current = null
        setDragging(false)
        if (dx > SWIPE_PX) onLike()
        else if (dx < -SWIPE_PX) onPass()
        else setDx(0)
      }}
      onPointerCancel={() => {
        start.current = null
        setDragging(false)
        setDx(0)
      }}
      onClickCapture={(e) => {
        // A drag is not a tap on the photo pager
        if (moved.current) {
          e.preventDefault()
          e.stopPropagation()
          moved.current = false
        }
      }}
    >
      <SnehCard
        card={card}
        priority={isTop}
        onPass={onPass}
        onLike={onLike}
        onIntro={onIntro}
        onExpired={onExpired}
        disabled={!!leaving}
      />
      {isTop && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-8 left-6 -rotate-12 rounded-[12px] border-4 border-success px-3 py-1 text-[28px] font-extrabold text-success"
            style={{ opacity: leaving === 1 ? 1 : like }}
          >
            <Heart className="inline size-6 fill-current" /> {t({ en: "LIKE", km: "ចូលចិត្ត" })}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-8 right-6 rotate-12 rounded-[12px] border-4 border-white bg-black/30 px-3 py-1 text-[28px] font-extrabold text-white"
            style={{ opacity: leaving === -1 ? 1 : nope }}
          >
            <X className="inline size-6" /> {t({ en: "PASS", km: "រំលង" })}
          </span>
        </>
      )}
    </div>
  )
}

function DoneForToday({ next }: { next: string | null }) {
  const { t, locale } = useLocale()
  return (
    <div className="mt-5 flex animate-scale-in flex-col items-center rounded-[28px] border border-line bg-surface px-6 py-14 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-pink-soft text-pink">
        <Clock className="size-9" />
      </span>
      <h2 lang={locale} className="mt-5 text-h3">
        {t({ en: "You’re done for today", km: "អ្នករួចរាល់សម្រាប់ថ្ងៃនេះ" })}
      </h2>
      <p lang={locale} className="mt-2 max-w-sm text-body-m text-muted-foreground">
        {t({
          en: `Five picks a day keeps it thoughtful.${next ? ` New picks arrive in ${next}` : ""} — meanwhile, say hi to your matches.`,
          km: `ប្រាំនាក់ក្នុងមួយថ្ងៃ ធ្វើឱ្យវាមានន័យ។${next ? ` ការជ្រើសរើសថ្មីមកក្នុង ${next}` : ""}`,
        })}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild className="press" lang={locale}>
          <Link href="/sneh/matches">
            <MessageSquareText /> {t({ en: "See matches", km: "មើលការផ្គូផ្គង" })}
          </Link>
        </Button>
        <Button variant="outline" asChild lang={locale}>
          <Link href="/sneh/likes">{t({ en: "Who likes you", km: "អ្នកណាចូលចិត្តអ្នក" })}</Link>
        </Button>
      </div>
    </div>
  )
}

function NoMatches() {
  const { t, locale } = useLocale()
  return (
    <div className="mt-5 flex animate-scale-in flex-col items-center rounded-[28px] border border-line bg-surface px-6 py-14 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-brand-soft text-brand-text">
        <SearchX className="size-9" />
      </span>
      <h2 lang={locale} className="mt-5 text-h3">
        {t({ en: "No one new nearby right now", km: "មិនទាន់មាននរណាថ្មីនៅជិតទេ" })}
      </h2>
      <p lang={locale} className="mt-2 max-w-sm text-body-m text-muted-foreground">
        {t({
          en: "Try a wider distance or age range, or check back tomorrow.",
          km: "សាកល្បងចម្ងាយ ឬអាយុឱ្យទូលាយជាងនេះ ឬត្រឡប់មកវិញថ្ងៃស្អែក។",
        })}
      </p>
      <Button asChild className="mt-6 press" lang={locale}>
        <Link href="/sneh/setup?step=preferences">
          <SlidersHorizontal /> {t({ en: "Adjust preferences", km: "កែចំណូលចិត្ត" })}
        </Link>
      </Button>
    </div>
  )
}
