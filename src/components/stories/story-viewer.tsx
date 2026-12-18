"use client"

/**
 * Full-screen story viewer (Figma: Story viewer · Desktop / Mobile).
 * Data: rings (keys.storyRings) for the order + auto-advance; the person's id comes from their ring
 * (or GET /users/{username} when they have no ring), then GET /users/{id}/stories (keys.userStories).
 *   • progress bars · tap left/right · hold or Space to pause · ←/→ · Esc closes
 *   • POST /stories/{id}/views when shown (ring turns grey once all are seen)
 *   • own story: viewers, sticker answers, delete · others: reply, quick reactions, stickers, report
 * Switching person updates the URL in place (no remount), so the next ring plays without a flash.
 */
import { useCallback, useEffect, useMemo, useRef, useState, ViewTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import {
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Eye,
  Flag,
  Loader2,
  Pause,
  Play,
  Send,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { LogoMark } from "@/components/brand/logo"
import { prefetchStories, useStoryLiveUpdates, useStoryRings } from "@/components/feed/stories-strip"
import { ReportDialog } from "@/components/report/report-flow"
import { InlineError } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { api, errorMessage, hasCode } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { REACTIONS } from "@/lib/reactions"
import { cn } from "@/lib/utils"
import type {
  HighlightDetailResponse,
  ReactionEmoji,
  StickerResponse,
  StoryResponse,
  StoryRingResponse,
  UserSummaryResponse,
} from "@/types/api"

import { AddToHighlightDialog, highlightKey, highlightsKey, useHighlightsAvailable } from "./story-highlights"
import { StickerAnswersSheet, ViewersSheet } from "./story-sheets"
import { StorySticker, type StickerView } from "./story-sticker"
import {
  adjacentRing,
  firstUnseenIndex,
  markStorySeen,
  ringsAfterDelete,
  ringsAfterSeen,
  storyBackground,
  storyDurationMs,
  storyKind,
} from "./story-utils"

const HOLD_MS = 180

/** Position in the current person's stories; -1 = their last story (when stepping back into them). */
type Pos = { user: string; i: number }

/** Opens a person's current stories (`username`) or one highlight (`highlightId`). */
export function StoryViewer({
  username: initialUsername = "",
  highlightId,
}: {
  username?: string
  highlightId?: string
}) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const me = useMe()
  const { mutate } = useSWRConfig()
  const { rings } = useStoryRings()
  /** The 9:16 stage (swipe feedback + person slide-in are transforms on it) */
  const stageRef = useRef<HTMLElement>(null)

  // Highlight mode: one highlight's stories, no ring navigation, no "seen" tracking
  const hlKey = highlightId ? highlightKey(highlightId) : null
  const hl = useApi(hlKey, () => api.highlights.get(highlightId as string))
  const [username, setUsername] = useState(highlightId ? `highlight:${highlightId}` : initialUsername)
  const ring = highlightId ? undefined : rings?.find((r) => r.user.username === username)
  const isMeUser = highlightId ? hl.data?.owner.id === me.id : username === me.username
  // No ring (e.g. a link from a profile or notification): resolve the id from the profile
  const profile = useApi(!highlightId && !ring && !isMeUser ? keys.profile(username) : null, () =>
    api.users.profile(username),
  )
  const userId = highlightId
    ? (hl.data?.owner.id ?? null)
    : isMeUser
      ? me.id
      : (ring?.user.id ?? profile.data?.id ?? null)
  const storiesKey = !highlightId && userId ? keys.userStories(userId) : null
  const storiesRes = useApi(storiesKey, () => api.users.stories(userId as string))
  const list = highlightId ? hl.data?.stories : storiesRes.data
  const navRings = useMemo(() => (highlightId ? [] : (rings ?? [])), [highlightId, rings])
  const person: UserSummaryResponse | null = highlightId
    ? (hl.data?.owner ?? null)
    : (ring?.user ?? (isMeUser ? me : null) ?? list?.[0]?.author ?? (profile.data ? { ...profile.data } : null))

  // Start at the first unseen story — decided once per person, so marking seen doesn't move us
  const [pos, setPos] = useState<Pos | null>(null)
  if (list && list.length > 0 && (!pos || pos.user !== username)) {
    setPos({ user: username, i: highlightId ? 0 : firstUnseenIndex(list) })
  }
  const rawIndex = pos?.user === username ? pos.i : 0
  const index = list && list.length > 0 ? (rawIndex < 0 ? list.length - 1 : Math.min(rawIndex, list.length - 1)) : 0
  const story: StoryResponse | null = list?.[index] ?? null

  // ── pause sources ──
  const [manualPause, setManualPause] = useState(false)
  const [held, setHeld] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState<"viewers" | "delete" | "report" | "highlight" | null>(null)
  const highlightsAvailable = useHighlightsAvailable()
  const [answersFor, setAnswersFor] = useState<StickerResponse | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const paused = manualPause || held || busy || !!sheet || !!answersFor || menuOpen || hidden
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === "hidden")
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  // ── navigation ──
  const close = useCallback(() => {
    if (window.history.length > 1) router.back()
    else router.push("/home")
  }, [router])

  const showPerson = useCallback(
    (r: StoryRingResponse | null, at: number, dir: 1 | -1 = at < 0 ? -1 : 1) => {
      if (!r) return close()
      setUsername(r.user.username)
      setPos({ user: r.user.username, i: at })
      window.history.replaceState(null, "", `/stories/${encodeURIComponent(r.user.username)}`)
      // Next person slides in from the side it came from (transform + opacity, interruptible)
      const el = stageRef.current
      if (el && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        el.animate(
          [
            { transform: `translate3d(${dir * 48}px,0,0)`, opacity: 0.4 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
        )
    },
    [close],
  )

  const next = useCallback(() => {
    if (!list) return
    if (index < list.length - 1) setPos({ user: username, i: index + 1 })
    else showPerson(adjacentRing(navRings, userId, 1), 0)
  }, [list, index, username, navRings, userId, showPerson])

  const prev = useCallback(() => {
    if (index > 0) setPos({ user: username, i: index - 1 })
    else {
      const p = adjacentRing(navRings, userId, -1)
      if (p) showPerson(p, -1)
    }
  }, [index, username, navRings, userId, showPerson])

  // Warm the next person's stories so auto-advance is instant
  const nextRing = adjacentRing(navRings, userId, 1)
  const prevRing = adjacentRing(navRings, userId, -1)

  // Live: a story removed while it is on screen → the next one takes its place; at the end, next person
  useStoryLiveUpdates((e) => {
    if (!story || !list || e.storyId !== story.id) return
    if (index >= list.length - 1) showPerson(nextRing, 0)
  })
  const nextUserId = nextRing?.user.id
  useEffect(() => {
    if (nextUserId) prefetchStories(nextUserId)
  }, [nextUserId])

  // An empty person (stories expired meanwhile): move on
  const emptyList = !!list && list.length === 0
  useEffect(() => {
    if (!emptyList) return
    const id = setTimeout(() => showPerson(nextRing, 0), 1200)
    return () => clearTimeout(id)
  }, [emptyList, nextRing, showPerson])

  // ── timer for photo / text / shared-post stories (videos advance on `ended`) ──
  const kind = story ? storyKind(story) : null
  const duration = story ? storyDurationMs(story) : 0
  const elapsed = useRef(0)
  const storyId = story?.id ?? null
  useEffect(() => {
    elapsed.current = 0
  }, [storyId])
  useEffect(() => {
    if (!storyId || paused || kind === "video") return
    const started = performance.now()
    const timer = setTimeout(next, Math.max(0, duration - elapsed.current))
    return () => {
      clearTimeout(timer)
      elapsed.current += performance.now() - started
    }
  }, [storyId, paused, kind, duration, next])

  // ── seen ──
  const seenSent = useRef(new Set<string>())
  useEffect(() => {
    if (highlightId || !story || story.isMine || story.seen || !userId || seenSent.current.has(story.id)) return
    seenSent.current.add(story.id)
    const id = story.id
    void mutate<StoryResponse[]>(keys.userStories(userId), (all) => (all ? markStorySeen(all, id) : all), {
      revalidate: false,
    })
    void mutate<StoryRingResponse[]>(
      keys.storyRings,
      (all) => (all && list ? ringsAfterSeen(all, userId, markStorySeen(list, id)) : all),
      { revalidate: false },
    )
    api.stories.markSeen(id).catch(() => seenSent.current.delete(id))
  }, [highlightId, story, userId, list, mutate])

  // Preload the next photo
  const upcoming = list?.[index + 1]
  useEffect(() => {
    const url = upcoming?.media?.kind === "image" ? upcoming.media.url : null
    if (url) new Image().src = url
  }, [upcoming])

  // ── keyboard ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      // Esc in the reply box leaves the box first; a second Esc closes the viewer
      if (e.key === "Escape" && el.matches("input, textarea")) return el.blur()
      if (el.closest("input, textarea, [contenteditable], [role=dialog], [role=menu]")) return
      if (e.key === "ArrowRight") next()
      else if (e.key === "ArrowLeft") prev()
      else if (e.key === "Escape") close()
      else if (e.key === " ") {
        e.preventDefault()
        setManualPause((p) => !p)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [next, prev, close])

  // ── tap / hold / swipe on the media ──
  // Tap left third = previous, elsewhere = next; hold = pause; drag sideways = previous / next person;
  // drag down = close. During a drag only the stage's transform changes (one write per frame).
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const didHold = useRef(false)
  const drag = useRef<{
    x0: number
    y0: number
    dx: number
    dy: number
    w: number
    axis: "x" | "down" | null
    raf: number
  } | null>(null)
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const paint = () => {
    const d = drag.current
    const el = stageRef.current
    if (!d || !el) return
    d.raf = 0
    if (d.axis === "x") el.style.transform = `translate3d(${d.dx}px,0,0)`
    else if (d.axis === "down")
      el.style.transform = `translate3d(0,${Math.max(0, d.dy)}px,0) scale(${1 - Math.min(0.12, d.dy / 2500)})`
  }
  /** Spring the stage back from where the finger left it. */
  function settle(from: string | null) {
    const el = stageRef.current
    if (!el) return
    el.style.transform = ""
    if (from && !reduceMotion())
      el.animate([{ transform: from }, { transform: "none" }], {
        duration: 220,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      })
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    didHold.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      x0: e.clientX,
      y0: e.clientY,
      dx: 0,
      dy: 0,
      w: e.currentTarget.getBoundingClientRect().width,
      axis: null,
      raf: 0,
    }
    holdTimer.current = setTimeout(() => {
      didHold.current = true
      setHeld(true)
    }, HOLD_MS)
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.x0
    d.dy = e.clientY - d.y0
    if (!d.axis && Math.hypot(d.dx, d.dy) > 12) {
      clearTimeout(holdTimer.current ?? undefined)
      d.axis = Math.abs(d.dx) > Math.abs(d.dy) ? "x" : d.dy > 0 ? "down" : null
      if (d.axis) setHeld(true) // pause while dragging
    }
    if (d.axis && !d.raf) d.raf = requestAnimationFrame(paint)
  }
  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    clearTimeout(holdTimer.current ?? undefined)
    const d = drag.current
    drag.current = null
    if (d?.raf) cancelAnimationFrame(d.raf)
    if (d?.axis === "x") {
      setHeld(false)
      const target = Math.abs(d.dx) > d.w * 0.2 ? (d.dx < 0 ? nextRing : prevRing) : null
      if (target) {
        if (stageRef.current) stageRef.current.style.transform = ""
        showPerson(target, 0, d.dx < 0 ? 1 : -1)
      } else settle(stageRef.current?.style.transform || null)
      return
    }
    if (d?.axis === "down") {
      if (d.dy > 120) return close()
      setHeld(false)
      settle(stageRef.current?.style.transform || null)
      return
    }
    if (didHold.current) {
      setHeld(false)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    if (e.clientX - rect.left < rect.width / 3) prev()
    else next()
  }
  function onPointerCancel() {
    clearTimeout(holdTimer.current ?? undefined)
    const d = drag.current
    drag.current = null
    if (d?.raf) cancelAnimationFrame(d.raf)
    if (d?.axis) settle(stageRef.current?.style.transform || null)
    setHeld(false)
  }

  // ── cache edits ──
  const patchStory = useCallback(
    (id: string, fn: (s: StoryResponse) => StoryResponse) => {
      if (hlKey) {
        void mutate<HighlightDetailResponse>(
          hlKey,
          (h) => (h ? { ...h, stories: h.stories.map((s) => (s.id === id ? fn(s) : s)) } : h),
          { revalidate: false },
        )
        return
      }
      if (!userId) return
      void mutate<StoryResponse[]>(keys.userStories(userId), (all) => all?.map((s) => (s.id === id ? fn(s) : s)), {
        revalidate: false,
      })
    },
    [hlKey, userId, mutate],
  )
  const patchSticker = (s: StickerView) => {
    if (!story || !s.id) return
    patchStory(story.id, (st) => ({
      ...st,
      stickers: st.stickers.map((x) => (x.id === s.id ? { ...x, ...s } : x)),
    }))
  }

  function reactTo(emoji: ReactionEmoji) {
    if (!story) return
    const id = story.id
    const prev = story.myReaction ?? null
    const next = prev === emoji ? null : emoji
    void optimistic({
      apply: () => patchStory(id, (s) => ({ ...s, myReaction: next })),
      rollback: () => patchStory(id, (s) => ({ ...s, myReaction: prev })),
      request: async () => void (next ? await api.stories.react(id, next) : await api.stories.unreact(id)),
      failMessage: t({ en: "Couldn’t send your reaction", km: "មិនអាចផ្ញើប្រតិកម្មបានទេ" }),
      locale,
    })
  }

  async function deleteStory() {
    if (!story || !userId || !list) return
    setSheet(null)
    const id = story.id
    const remaining = list.filter((s) => s.id !== id)
    if (highlightId && hlKey) {
      // In a highlight, "delete" removes the story from the highlight only
      try {
        await api.highlights.removeStory(highlightId, id)
        void mutate<HighlightDetailResponse>(hlKey, (h) => (h ? { ...h, stories: remaining } : h), {
          revalidate: false,
        })
        void mutate(highlightsKey(userId))
        toast.success(t({ en: "Removed from the highlight", km: "បានដកចេញពីរឿងលេចធ្លោ" }))
        if (remaining.length === 0) close()
      } catch (e) {
        toast.error(errorMessage(e, locale))
      }
      return
    }
    try {
      await api.stories.remove(id)
      void mutate(keys.userStories(userId), remaining, { revalidate: false })
      void mutate<StoryRingResponse[]>(
        keys.storyRings,
        (all) => (all ? ringsAfterDelete(all, userId, remaining.length) : all),
        {
          revalidate: false,
        },
      )
      toast.success(t({ en: "Story deleted", km: "បានលុបរឿង" }))
      if (remaining.length === 0) close()
    } catch (e) {
      toast.error(t({ en: "Couldn’t delete this story", km: "មិនអាចលុបរឿងនេះបានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  const loading = !list && !storiesRes.error && !profile.error && !hl.error
  const failed = storiesRes.error ?? profile.error ?? hl.error
  const notFound = hasCode(failed, "NOT_FOUND")

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink text-white" lang={locale}>
      <Link href="/home" className="absolute top-6 left-8 hidden items-center gap-2.5 md:flex" aria-label="Zolie home">
        <LogoMark className="size-9" />
        <span className="text-[28px] leading-9 font-bold tracking-[-0.04em]">zolie</span>
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label={t({ en: "Close stories", km: "បិទរឿង" })}
        className="absolute top-5 right-6 z-20 hidden size-11 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus md:flex"
      >
        <X className="size-6" />
      </button>

      <div className="flex items-center gap-8 lg:gap-10">
        <SidePerson
          ring={prevRing}
          label={t({ en: "Previous", km: "មុន" })}
          onClick={() => showPerson(prevRing, 0, -1)}
        />
        <button
          type="button"
          onClick={prev}
          disabled={!story || (index === 0 && !prevRing)}
          aria-label={t({ en: "Previous story", km: "រឿងមុន" })}
          className="hidden size-11 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-30 md:flex"
        >
          <ChevronLeft className="size-6" />
        </button>

        <section
          ref={stageRef}
          aria-roledescription={t({ en: "story", km: "រឿង" })}
          aria-label={person ? `${person.username} · ${list ? `${index + 1} / ${list.length}` : ""}` : undefined}
          className="relative h-dvh w-screen overflow-hidden bg-black select-none md:aspect-[9/16] md:h-[min(800px,calc(100dvh-80px))] md:w-auto md:rounded-[28px]"
        >
          {/* media */}
          {story && (
            <div key={story.id} className="absolute inset-0 animate-fade-in">
              <StoryMedia
                story={story}
                paused={paused}
                muted={muted}
                onEnded={next}
                onExpired={() => {
                  const key = hlKey ?? storiesKey
                  if (key) void mutate(key)
                }}
              />
            </div>
          )}
          {loading && (
            <div className="absolute inset-0 bg-ink-raised" aria-busy="true">
              <div className="shimmer absolute inset-0 opacity-25" />
            </div>
          )}
          {!loading && (failed || emptyList) && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              {failed && !notFound ? (
                <InlineError
                  error={failed}
                  onRetry={() => void storiesRes.mutate()}
                  className="w-full text-foreground"
                />
              ) : (
                <p className="text-center text-title-m text-white/80">
                  {t({ en: "No stories right now", km: "មិនមានរឿងនៅពេលនេះទេ" })}
                </p>
              )}
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[linear-gradient(180deg,rgba(0,0,0,0.5),transparent)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(0deg,rgba(0,0,0,0.55),transparent)]" />

          {/* tap left / right, hold to pause */}
          {story && (
            <div
              role="presentation"
              className="absolute inset-x-0 top-20 bottom-20 touch-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              onContextMenu={(e) => e.preventDefault()}
            />
          )}

          {/* progress */}
          <div className="absolute inset-x-3 top-3 flex gap-1" aria-hidden="true">
            {(list ?? [null]).map((s, k) => (
              <span key={s?.id ?? k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
                {s && (
                  <ProgressFill
                    key={k === index ? `${s.id}-on` : s.id}
                    state={k < index ? "done" : k === index ? "active" : "todo"}
                    duration={duration}
                    paused={paused}
                    video={kind === "video" && k === index}
                  />
                )}
              </span>
            ))}
          </div>

          {/* header */}
          <header className="absolute inset-x-3 top-7 flex items-center gap-2.5">
            {person && (
              <Link
                href={`/u/${person.username}`}
                className="flex min-w-0 items-center gap-2.5 rounded-full outline-none focus-visible:shadow-focus"
              >
                <ViewTransition name={`story-${person.id}`} share={{ tab: "none", default: "morph" }} default="none">
                  <span className="block rounded-full">
                    <UserAvatar src={person.avatarUrl} alt="" size={36} />
                  </span>
                </ViewTransition>
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-label-m">
                  <span className="truncate">{person.username}</span>
                  {hl.data && <span className="truncate text-caption text-white/75">· {hl.data.title}</span>}
                  {story && (
                    <span className="text-caption text-white/75">
                      <RelativeTime iso={story.createdAt} />
                    </span>
                  )}
                  {story?.audience === "close_friends" && (
                    <span className="flex items-center gap-0.5 rounded-full bg-[#22c55e] px-1.5 text-[10px] font-bold">
                      <Star className="size-2.5 fill-current" aria-hidden="true" />{" "}
                      {t({ en: "Close friends", km: "មិត្តជិតស្និទ្ធ" })}
                    </span>
                  )}
                </span>
              </Link>
            )}
            <div className="ml-auto flex items-center">
              <IconBtn
                label={manualPause ? t({ en: "Play", km: "ចាក់" }) : t({ en: "Pause", km: "ផ្អាក" })}
                onClick={() => setManualPause((p) => !p)}
              >
                {paused ? <Play className="size-5 fill-current" /> : <Pause className="size-5 fill-current" />}
              </IconBtn>
              {kind === "video" && (
                <IconBtn
                  label={muted ? t({ en: "Unmute", km: "បើកសំឡេង" }) : t({ en: "Mute", km: "បិទសំឡេង" })}
                  onClick={() => setMuted((m) => !m)}
                >
                  {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                </IconBtn>
              )}
              {story && (
                <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={t({ en: "More options", km: "ជម្រើសផ្សេងទៀត" })}
                      className="flex size-9 items-center justify-center rounded-full outline-none hover:bg-white/15 focus-visible:shadow-focus"
                    >
                      <Ellipsis className="size-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" lang={locale}>
                    {story.isMine && highlightsAvailable && !highlightId && (
                      <DropdownMenuItem onSelect={() => setSheet("highlight")}>
                        <Star /> {t({ en: "Add to highlight", km: "បន្ថែមទៅរឿងលេចធ្លោ" })}
                      </DropdownMenuItem>
                    )}
                    {story.isMine ? (
                      <DropdownMenuItem variant="destructive" onSelect={() => setSheet("delete")}>
                        <Trash2 />{" "}
                        {highlightId
                          ? t({ en: "Remove from highlight", km: "ដកចេញពីរឿងលេចធ្លោ" })
                          : t({ en: "Delete story", km: "លុបរឿង" })}
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onSelect={() => setSheet("report")}>
                        <Flag /> {t({ en: "Report story", km: "រាយការណ៍រឿង" })}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <IconBtn label={t({ en: "Close", km: "បិទ" })} onClick={close} className="md:hidden">
                <X className="size-6" />
              </IconBtn>
            </div>
          </header>

          {/* stickers at their saved spots */}
          {story?.stickers.map((s) => (
            <div
              key={s.id}
              className="absolute z-10"
              style={{
                left: `${s.x * 100}%`,
                top: `${s.y * 100}%`,
                transform: `translate(-50%,-50%) scale(${(s.scale || 1) * 0.92}) rotate(${s.rotation || 0}deg)`,
              }}
            >
              {/* The enter animation lives on an inner box so it can't override the positioning transform */}
              <div className="animate-scale-in">
                <StorySticker
                  sticker={s}
                  storyId={story.id}
                  isMine={story.isMine}
                  onInteract={setBusy}
                  onChange={patchSticker}
                  onOpenAnswers={() => setAnswersFor(s)}
                />
              </div>
            </div>
          ))}

          {/* footer */}
          {story && (
            <footer className="absolute inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-10 flex items-center gap-2">
              {highlightId ? null : story.isMine ? (
                <button
                  type="button"
                  onClick={() => setSheet("viewers")}
                  className="flex h-11 press items-center gap-2 rounded-full bg-black/35 px-4 text-label-m outline-none focus-visible:shadow-focus"
                >
                  <Eye className="size-5" aria-hidden="true" />
                  {t({
                    en: `${story.viewCount ?? 0} ${story.viewCount === 1 ? "viewer" : "viewers"}`,
                    km: `អ្នកមើល ${story.viewCount ?? 0}`,
                  })}
                </button>
              ) : (
                <ReplyBar key={story.id} story={story} onBusy={setBusy} onReact={reactTo} />
              )}
            </footer>
          )}
        </section>

        <button
          type="button"
          onClick={next}
          disabled={!story}
          aria-label={t({ en: "Next story", km: "រឿងបន្ទាប់" })}
          className="hidden size-11 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-30 md:flex"
        >
          <ChevronRight className="size-6" />
        </button>
        <SidePerson ring={nextRing} label={t({ en: "Next", km: "បន្ទាប់" })} onClick={() => showPerson(nextRing, 0)} />
      </div>

      {story?.isMine && !highlightId && sheet === "highlight" && (
        <AddToHighlightDialog storyId={story.id} open onOpenChange={(o) => !o && setSheet(null)} />
      )}
      {story?.isMine && (
        <ViewersSheet
          storyId={story.id}
          viewCount={story.viewCount}
          open={sheet === "viewers"}
          onOpenChange={(o) => setSheet(o ? "viewers" : null)}
        />
      )}
      {story?.isMine && (
        <StickerAnswersSheet storyId={story.id} sticker={answersFor} onOpenChange={(o) => !o && setAnswersFor(null)} />
      )}
      {story && !story.isMine && sheet === "report" && (
        <ReportDialog
          target={{ type: "story", id: story.id, label: `@${story.author.username}` }}
          open
          onOpenChange={(o) => !o && setSheet(null)}
        />
      )}
      <Dialog open={sheet === "delete"} onOpenChange={(o) => !o && setSheet(null)}>
        <DialogContent size="sm">
          <DialogTitle>{t({ en: "Delete this story?", km: "លុបរឿងនេះ?" })}</DialogTitle>
          <DialogDescription>
            {t({
              en: "It will disappear for everyone, with its replies and sticker answers.",
              km: "វានឹងបាត់សម្រាប់គ្រប់គ្នា រួមទាំងការឆ្លើយតប និងចម្លើយស្ទីគ័រ។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSheet(null)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button variant="destructive" onClick={() => void deleteStory()}>
              {t({ en: "Delete", km: "លុប" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StoryMedia({
  story,
  paused,
  muted,
  onEnded,
  onExpired,
}: {
  story: StoryResponse
  paused: boolean
  muted: boolean
  onEnded: () => void
  onExpired: () => void
}) {
  const { t, locale } = useLocale()
  const videoRef = useRef<HTMLVideoElement>(null)
  const kind = storyKind(story)

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (paused) v.pause()
    else void v.play().catch(() => {})
  }, [paused])

  // Video progress: one transform write per frame while playing (no React state)
  useEffect(() => {
    const v = videoRef.current
    const bar = document.getElementById("story-video-bar")
    if (!v || !bar || paused) return
    let raf = 0
    const tick = () => {
      if (v.duration > 0) bar.style.transform = `scaleX(${v.currentTime / v.duration})`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, story.id])

  if (kind === "image") {
    return (
      <RemoteImage
        src={story.media?.url}
        alt={t({ en: `${story.author.displayName}’s story`, km: `រឿងរបស់ ${story.author.displayName}` })}
        fill
        priority
        sizes="(min-width: 768px) 450px, 100vw"
        className="object-cover"
        placeholderClassName="bg-ink-raised"
        onExpired={onExpired}
      />
    )
  }
  if (kind === "video") {
    return (
      <video
        ref={videoRef}
        src={story.media?.url ?? undefined}
        autoPlay
        muted={muted}
        playsInline
        preload="auto"
        onEnded={onEnded}
        onError={onExpired}
        className="absolute inset-0 size-full object-cover"
      />
    )
  }
  if (kind === "post" && story.sharedPost) {
    const p = story.sharedPost
    const cover = p.media.find((m) => m.kind === "image")?.url ?? null
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(160deg,#2a1458,#0d0620)] p-8">
        <Link
          href={`/post/${p.id}`}
          onMouseEnter={() => prefetch(keys.post(p.id), () => api.posts.get(p.id))}
          className="relative z-20 w-full max-w-[300px] animate-scale-in overflow-hidden rounded-[22px] bg-surface text-foreground shadow-lg outline-none focus-visible:shadow-focus"
        >
          <span className="flex items-center gap-2 p-3">
            <UserAvatar src={p.author.avatarUrl} alt="" size={28} />
            <span className="truncate text-label-m">{p.author.username}</span>
          </span>
          {cover && (
            <span className="relative block aspect-square">
              <RemoteImage src={cover} alt="" fill sizes="300px" className="object-cover" onExpired={onExpired} />
            </span>
          )}
          {p.caption && (
            <span dir="auto" className="line-clamp-3 p-3 text-body-s text-muted-foreground">
              {p.caption}
            </span>
          )}
          <span lang={locale} className="block border-t border-line p-3 text-center text-label-m text-brand-text">
            {t({ en: "View post", km: "មើលការបង្ហោះ" })}
          </span>
        </Link>
      </div>
    )
  }
  const bg = storyBackground(story.textBackground)
  return (
    <div
      className={cn("absolute inset-0 flex items-center justify-center p-8", bg.className)}
      style={bg.color ? { background: bg.color } : undefined}
    >
      <p
        dir="auto"
        className="text-center text-h2 leading-snug font-bold [overflow-wrap:anywhere] whitespace-pre-line drop-shadow"
      >
        {story.text}
      </p>
    </div>
  )
}

function ProgressFill({
  state,
  duration,
  paused,
  video,
}: {
  state: "done" | "active" | "todo"
  duration: number
  paused: boolean
  video: boolean
}) {
  if (state !== "active") {
    return (
      <span
        className={cn("block h-full origin-left rounded-full bg-white", state === "done" ? "scale-x-100" : "scale-x-0")}
      />
    )
  }
  if (video) {
    // Driven by the video's timeupdate (transform only)
    return <span id="story-video-bar" className="block h-full origin-left scale-x-0 rounded-full bg-white" />
  }
  return (
    <span
      className="block h-full origin-left animate-progress rounded-full bg-white"
      style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? "paused" : "running" }}
    />
  )
}

function ReplyBar({
  story,
  onBusy,
  onReact,
}: {
  story: StoryResponse
  onBusy: (b: boolean) => void
  /** Toggle my reaction (POST / DELETE /stories/{id}/reactions) */
  onReact: (emoji: ReactionEmoji) => void
}) {
  const { t, locale } = useLocale()
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  // Inline "Sent" confirmation (a toast here would cover the quick-react buttons for seconds)
  const [sent, setSent] = useState(false)
  const [popped, setPopped] = useState<string | null>(null)
  const [sentCount, setSentCount] = useState(0)
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(false), 2200)
    return () => clearTimeout(id)
  }, [sent])

  async function send(value: string) {
    const body = value.trim()
    if (!body || sending) return
    setSending(true)
    try {
      await api.stories.reply(story.id, body)
      setText("")
      setSent(true)
      setSentCount((n) => n + 1)
    } catch (e) {
      toast.error(
        hasCode(e, "FORBIDDEN")
          ? t({ en: "This person doesn’t accept replies from you.", km: "បុគ្គលនេះមិនទទួលការឆ្លើយតបពីអ្នកទេ។" })
          : errorMessage(e, locale),
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="relative flex flex-1 flex-col gap-2">
      {sent && (
        <p
          role="status"
          lang={locale}
          className="pointer-events-none absolute -top-10 left-1 animate-fade-in rounded-full bg-black/65 px-3 py-1.5 text-label-s"
        >
          {t({
            en: `Sent to ${story.author.username} · in Messages`,
            km: `បានផ្ញើទៅ ${story.author.username} · ក្នុងសារ`,
          })}
        </p>
      )}
      {/* Quick reactions (same 7 as posts): the author gets them in Messages with the story preview */}
      <div className="flex items-center justify-between" role="group" aria-label={t({ en: "React", km: "ប្រតិកម្ម" })}>
        {REACTIONS.map((r) => (
          <button
            key={r.emoji}
            type="button"
            aria-label={locale === "km" ? r.labelKm : r.label}
            aria-pressed={story.myReaction === r.emoji}
            onClick={() => {
              setPopped(r.emoji)
              setSentCount((n) => n + 1)
              onReact(r.emoji)
            }}
            className={cn(
              "flex size-11 items-center justify-center rounded-full text-[24px] transition-colors duration-micro outline-none focus-visible:shadow-focus",
              story.myReaction === r.emoji && "bg-white/25",
            )}
          >
            <span
              key={popped === r.emoji ? `${r.emoji}-${sentCount}` : r.emoji}
              className={popped === r.emoji ? "animate-pop" : undefined}
            >
              {r.emoji}
            </span>
          </button>
        ))}
      </div>
      <form
        className="flex items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          void send(text)
        }}
      >
        <label className="sr-only" htmlFor="story-reply">
          {t({ en: `Reply to ${story.author.username}`, km: `ឆ្លើយតប ${story.author.username}` })}
        </label>
        <input
          id="story-reply"
          value={text}
          maxLength={2000}
          dir="auto"
          onFocus={() => onBusy(true)}
          onBlur={() => onBusy(false)}
          onChange={(e) => setText(e.target.value)}
          placeholder={t({ en: `Reply to ${story.author.username}…`, km: `ឆ្លើយតប ${story.author.username}…` })}
          className="h-11 min-w-0 flex-1 rounded-full border border-white/50 bg-transparent px-4 text-body-m text-white outline-none placeholder:text-white/70 focus-visible:border-white"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label={t({ en: "Send reply", km: "ផ្ញើការឆ្លើយតប" })}
          className="flex size-11 press items-center justify-center rounded-full outline-none hover:bg-white/10 focus-visible:shadow-focus disabled:opacity-40"
        >
          {sending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        </button>
      </form>
    </div>
  )
}

function SidePerson({ ring, label, onClick }: { ring: StoryRingResponse | null; label: string; onClick: () => void }) {
  if (!ring) return <div className="hidden w-[180px] lg:block" />
  const u = ring.user
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => prefetchStories(u.id)}
      aria-label={`${label}: ${u.username}`}
      className="hidden aspect-[9/16] w-[180px] press flex-col items-center justify-center gap-2 rounded-[20px] bg-white/5 opacity-70 transition-opacity duration-standard outline-none hover:opacity-100 focus-visible:shadow-focus lg:flex"
    >
      <UserAvatar
        src={u.avatarUrl}
        alt=""
        size={64}
        ring={!ring.hasUnseen ? "seen" : ring.isCloseFriends ? "close-friends" : "story"}
      />
      <span className="max-w-full truncate px-3 text-label-m">{u.username}</span>
    </button>
  )
}

function IconBtn({
  children,
  label,
  onClick,
  className,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-full outline-none hover:bg-white/15 focus-visible:shadow-focus",
        className,
      )}
    >
      {children}
    </button>
  )
}
