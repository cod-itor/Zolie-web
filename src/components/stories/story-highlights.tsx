"use client"

/**
 * Story highlights — a row of 64 px circles under the profile bio ("New" first for the owner),
 * and "Add to highlight" in the story viewer's ⋯ menu.
 *
 * Capability-gated: there is no highlights API yet, so `useHighlightsAvailable()` is false and
 * everything here renders nothing. When the endpoints land (api.highlights …), flip the hook to read
 * the capability and fill `useHighlights`. D mounts the row under the bio:
 *   <StoryHighlightsRow userId={profile.id} isMe={profile.isMe} />
 */
import Link from "next/link"
import { Plus } from "lucide-react"

import { RemoteImage } from "@/components/shared/remote-image"
import { useLocale } from "@/lib/i18n/locale"

export type StoryHighlight = { id: string; title: string; coverUrl: string | null }

/** false until the server answers with a highlights capability (no endpoint exists yet). */
export function useHighlightsAvailable(): boolean {
  return false
}

/** The person's highlights (empty until the API exists). */
function useHighlights(userId: string, enabled: boolean): StoryHighlight[] {
  void userId
  void enabled
  return []
}

export function StoryHighlightsRow({ userId, isMe }: { userId: string; isMe: boolean }) {
  const { t, locale } = useLocale()
  const available = useHighlightsAvailable()
  const items = useHighlights(userId, available)
  if (!available || (!isMe && items.length === 0)) return null
  return (
    <nav
      aria-label={t({ en: "Highlights", km: "រឿងលេចធ្លោ" })}
      className="-mx-4 mt-4 scrollbar-none overflow-x-auto px-4"
    >
      <ul className="flex gap-3">
        {isMe && (
          <li>
            <Link
              href="/stories/create"
              className="flex w-[72px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
            >
              <span className="flex size-16 items-center justify-center rounded-full border border-dashed border-line-default text-muted-foreground">
                <Plus className="size-6" aria-hidden="true" />
              </span>
              <span lang={locale} className="w-full truncate text-center text-caption">
                {t({ en: "New", km: "ថ្មី" })}
              </span>
            </Link>
          </li>
        )}
        {items.map((h) => (
          <li key={h.id}>
            <Link
              href={`/stories/highlights/${h.id}`}
              className="flex w-[72px] flex-col items-center gap-1.5 rounded-[14px] outline-none focus-visible:shadow-focus"
            >
              <span className="relative block size-16 overflow-hidden rounded-full border border-line bg-subtle">
                <RemoteImage src={h.coverUrl} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="w-full truncate text-center text-caption">{h.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
