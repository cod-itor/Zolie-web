"use client"

/**
 * Story highlights (V10).
 *   • StoryHighlightsRow — 64 px circles under the profile bio ("New" first for the owner);
 *     a highlight opens in the story viewer (/stories/highlights/{id}).
 *   • NewHighlightDialog — title + pick stories (current + archive: GET /me/stories/archive) → POST /me/highlights
 *   • AddToHighlightDialog — from the viewer's ⋯ menu: PUT /me/highlights/{id}/stories/{storyId}, or a new highlight
 * D mounts the row under the bio:  <StoryHighlightsRow userId={profile.id} isMe={profile.isMe} />
 */
import { useMemo, useState } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Check, Loader2, Plus, Type } from "lucide-react"
import { toast } from "sonner"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import { prefetch, useApi, useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { HighlightResponse, StoryResponse } from "@/types/api"

import { storyBackground } from "./story-utils"

export const highlightsKey = (userId: string) => ["highlights", userId] as const
export const highlightKey = (id: string) => ["highlight", id] as const
const archiveProbeKey = (userId: string) => ["story-archive-probe", userId] as const
const TITLE_MAX = 40

/** Highlights are live on the API (V10). Kept as a hook so the UI can be gated again if needed. */
export function useHighlightsAvailable(): boolean {
  return true
}

export function StoryHighlightsRow({ userId, isMe }: { userId: string; isMe: boolean }) {
  const { t, locale } = useLocale()
  const available = useHighlightsAvailable()
  const res = useApi(available ? highlightsKey(userId) : null, () => api.highlights.byUser(userId))
  // Owner: "New" only once I have a story to put in it — live (same cache as the viewer) or archived
  // (the archive lists expired stories only; one item is enough to know)
  const live = useApi(available && isMe ? keys.userStories(userId) : null, () => api.users.stories(userId))
  const archived = useApi(available && isMe ? archiveProbeKey(userId) : null, () => api.stories.archive({ limit: 1 }))
  const [creating, setCreating] = useState(false)
  const items = res.data ?? []
  const hasStory = (live.data?.length ?? 0) > 0 || (archived.data?.items.length ?? 0) > 0
  const showNew = isMe && hasStory
  // Nothing (no row, no gap) until there is something to show: a highlight, or "New" for the owner
  if (!available || !res.data || (items.length === 0 && !showNew)) return null
  return (
    <nav
      aria-label={t({ en: "Highlights", km: "រឿងលេចធ្លោ" })}
      className="-mx-4 mt-4 scrollbar-none overflow-x-auto px-4"
    >
      <ul className="flex gap-3">
        {showNew && (
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex w-[72px] press flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
            >
              <span className="flex size-16 items-center justify-center rounded-full border border-dashed border-line-default text-muted-foreground">
                <Plus className="size-6" aria-hidden="true" />
              </span>
              <span lang={locale} className="w-full truncate text-center text-caption">
                {t({ en: "New", km: "ថ្មី" })}
              </span>
            </button>
          </li>
        )}
        {items.map((h) => (
          <li key={h.id} className="animate-scale-in">
            <HighlightBubble h={h} />
          </li>
        ))}
      </ul>
      {isMe && <NewHighlightDialog open={creating} onOpenChange={setCreating} />}
    </nav>
  )
}

function HighlightBubble({ h }: { h: HighlightResponse }) {
  const warm = () => prefetch(highlightKey(h.id), () => api.highlights.get(h.id))
  return (
    <Link
      href={`/stories/highlights/${h.id}`}
      onMouseEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
      className="group flex w-[72px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
    >
      <span className="relative block size-16 overflow-hidden rounded-full border-2 border-line-default bg-subtle p-0.5 transition-transform duration-micro group-hover:scale-[1.04] group-active:scale-95">
        <span className="relative block size-full overflow-hidden rounded-full">
          <RemoteImage src={h.cover?.url} alt="" fill sizes="64px" className="object-cover" />
        </span>
      </span>
      <span dir="auto" className="w-full truncate text-center text-caption">
        {h.title}
      </span>
    </Link>
  )
}

/** Small 9:16 thumbnail of a story (photo, text background, video poster-less tile). */
function StoryThumb({ s }: { s: StoryResponse }) {
  if (s.media?.kind === "image")
    return <RemoteImage src={s.media.url} alt="" fill sizes="96px" className="object-cover" />
  if (s.text) {
    const bg = storyBackground(s.textBackground)
    return (
      <span
        className={cn(
          "flex size-full items-center justify-center p-1.5 text-center text-[10px] font-bold text-white",
          bg.className,
        )}
        style={bg.color ? { background: bg.color } : undefined}
      >
        <span className="line-clamp-4">{s.text}</span>
      </span>
    )
  }
  return (
    <span className="flex size-full items-center justify-center bg-ink-raised text-white/70">
      <Type className="size-5" aria-hidden="true" />
    </span>
  )
}

/** Title + pick stories from the current ones and the archive → POST /me/highlights. */
export function NewHighlightDialog({
  open,
  onOpenChange,
  initialStoryId,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initialStoryId?: string
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { mutate } = useSWRConfig()
  const [title, setTitle] = useState("")
  const [picked, setPicked] = useState<string[]>(initialStoryId ? [initialStoryId] : [])
  const [saving, setSaving] = useState(false)
  const current = useApi(open && me ? keys.userStories(me.id) : null, () => api.users.stories(me!.id))
  const archive = useCursorList<StoryResponse>(open ? ["story-archive"] : null, (cursor) =>
    api.stories.archive({ cursor, limit: 30 }),
  )
  const stories = useMemo(() => {
    const seen = new Set<string>()
    return [...(current.data ?? []), ...archive.items].filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
  }, [current.data, archive.items])

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  async function save() {
    if (!me || !title.trim() || picked.length === 0) return
    setSaving(true)
    try {
      await api.highlights.create({
        title: title.trim().slice(0, TITLE_MAX),
        storyIds: picked,
        coverStoryId: picked[0],
      })
      void mutate(highlightsKey(me.id))
      toast.success(t({ en: "Highlight created", km: "បានបង្កើតរឿងលេចធ្លោ" }))
      setTitle("")
      setPicked([])
      onOpenChange(false)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-[520px]" lang={locale}>
        <DialogTitle>{t({ en: "New highlight", km: "រឿងលេចធ្លោថ្មី" })}</DialogTitle>
        <DialogDescription>
          {t({
            en: "Name it and pick the stories to keep on your profile.",
            km: "ដាក់ឈ្មោះ ហើយជ្រើសរឿងដែលចង់រក្សាទុកលើប្រវត្តិរូប។",
          })}
        </DialogDescription>
        <input
          value={title}
          dir="auto"
          maxLength={TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t({ en: "Title (e.g. Kampot)", km: "ចំណងជើង (ឧ. កំពត)" })}
          aria-label={t({ en: "Title", km: "ចំណងជើង" })}
          className="h-11 w-full rounded-full border border-line-default bg-surface px-4 text-body-m outline-none focus-visible:shadow-focus"
        />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {archive.error && stories.length === 0 ? (
            <InlineError compact error={archive.error} onRetry={() => void archive.refresh()} />
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {stories.map((s) => {
                const on = picked.includes(s.id)
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.id)}
                      className={cn(
                        "relative block aspect-[9/16] w-full overflow-hidden rounded-[12px] outline-none focus-visible:shadow-focus",
                        on && "ring-[3px] ring-primary",
                      )}
                    >
                      <StoryThumb s={s} />
                      <span
                        className={cn(
                          "absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border-2 border-white text-white",
                          on ? "bg-primary" : "bg-black/30",
                        )}
                      >
                        {on && <Check className="size-3.5 animate-pop" strokeWidth={3} aria-hidden="true" />}
                      </span>
                    </button>
                  </li>
                )
              })}
              {(archive.isLoading || current.isLoading) &&
                Array.from({ length: 4 }, (_, i) => (
                  <li key={`s${i}`}>
                    <Skeleton className="aspect-[9/16] w-full rounded-[12px]" />
                  </li>
                ))}
            </ul>
          )}
          {!archive.isLoading && !current.isLoading && stories.length === 0 && (
            <p className="py-6 text-center text-body-s text-muted-foreground">
              {t({ en: "No stories yet. Share one first.", km: "មិនទាន់មានរឿងទេ។ សូមចែករំលែកមួយជាមុនសិន។" })}
            </p>
          )}
          <ListFooter list={archive} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t({ en: "Cancel", km: "បោះបង់" })}
          </Button>
          <Button
            disabled={!title.trim() || picked.length === 0 || saving}
            onClick={() => void save()}
            className="press"
          >
            {saving && <Loader2 className="animate-spin" />}
            {t({ en: "Create", km: "បង្កើត" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Viewer ⋯ → "Add to highlight": pick one of my highlights, or start a new one with this story. */
export function AddToHighlightDialog({
  storyId,
  open,
  onOpenChange,
}: {
  storyId: string
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  const { mutate } = useSWRConfig()
  const list = useApi(open && me ? highlightsKey(me.id) : null, () => api.highlights.byUser(me!.id))
  const [busy, setBusy] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  async function add(h: HighlightResponse) {
    if (!me) return
    setBusy(h.id)
    try {
      await api.highlights.addStory(h.id, storyId)
      void mutate(highlightsKey(me.id))
      void mutate(highlightKey(h.id))
      toast.success(t({ en: `Added to “${h.title}”`, km: `បានបន្ថែមទៅ “${h.title}”` }))
      onOpenChange(false)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(null)
    }
  }

  if (creating)
    return <NewHighlightDialog open initialStoryId={storyId} onOpenChange={(o) => !o && onOpenChange(false)} />

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]" lang={locale}>
        <DialogTitle>{t({ en: "Add to highlight", km: "បន្ថែមទៅរឿងលេចធ្លោ" })}</DialogTitle>
        <DialogDescription>
          {t({ en: "It stays on your profile after the story ends.", km: "វានៅលើប្រវត្តិរូបបន្ទាប់ពីរឿងបញ្ចប់។" })}
        </DialogDescription>
        <ul className="flex max-h-[50dvh] flex-col gap-1 overflow-y-auto">
          <li>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex min-h-14 w-full items-center gap-3 rounded-[14px] px-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus"
            >
              <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-line-default">
                <Plus className="size-5" aria-hidden="true" />
              </span>
              <span className="text-title-s">{t({ en: "New highlight", km: "រឿងលេចធ្លោថ្មី" })}</span>
            </button>
          </li>
          {!list.data && !list.error && (
            <li className="flex items-center gap-3 px-2 py-1">
              <Skeleton className="size-12 rounded-full" />
              <Skeleton className="h-4 w-32 rounded-full" />
            </li>
          )}
          {list.data?.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void add(h)}
                className="flex min-h-14 w-full items-center gap-3 rounded-[14px] px-2 text-left outline-none hover:bg-subtle focus-visible:shadow-focus disabled:opacity-60"
              >
                <span className="relative size-12 overflow-hidden rounded-full bg-subtle">
                  <RemoteImage src={h.cover?.url} alt="" fill sizes="48px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="block truncate text-title-s">
                    {h.title}
                  </span>
                  <span className="block text-caption text-faint">
                    {t({ en: `${h.storyCount} stories`, km: `រឿង ${h.storyCount}` })}
                  </span>
                </span>
                {busy === h.id && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
