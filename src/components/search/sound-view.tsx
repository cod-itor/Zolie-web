"use client"

/** /sounds/[id]: GET /sounds/{id} (same key as the Clips uploader) + GET /sounds/{id}/reels grid. */
import { useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Music, Pause, Play, Send, SquarePlay } from "lucide-react"
import { cn } from "@/lib/utils"

import { ShareDialog } from "@/components/feed/share-dialog"
import { InlineError, ListFooter, useFirstLoad } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { duration, fullNumber } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { ReelResponse } from "@/types/api"

import { GridEmpty, GridSkeleton, ReelGrid } from "./collection-header"

export function SoundView() {
  const { id } = useParams<{ id: string }>()
  const { t, locale } = useLocale()
  const sound = useApi(["sound", id], () => api.sounds.get(id))
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const s = sound.data

  if (sound.error && !s) return <InlineError error={sound.error} onRetry={() => void sound.mutate()} />

  return (
    <>
      <section className="flex animate-enter flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
        <button
          type="button"
          disabled={!s?.audioUrl}
          onClick={() => {
            const el = audio.current
            if (!el) return
            if (el.paused) void el.play().catch(() => {})
            else el.pause()
          }}
          aria-label={playing ? t({ en: "Pause", km: "ផ្អាក" }) : t({ en: "Play", km: "ចាក់" })}
          className="flex size-[124px] shrink-0 press items-center justify-center rounded-[24px] bg-sunrise outline-none focus-visible:shadow-focus disabled:opacity-70 sm:size-[160px]"
        >
          <span
            className={cn(
              "flex size-16 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-md transition-transform duration-standard ease-spring",
              playing && "scale-110",
            )}
          >
            {playing ? <Pause className="size-7 fill-current" /> : <Play className="ml-1 size-7 fill-current" />}
          </span>
        </button>
        {s?.audioUrl && (
          <audio
            ref={audio}
            src={s.audioUrl}
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => void sound.mutate()}
          />
        )}
        <div className="min-w-0">
          <p lang={locale} className="flex items-center gap-1.5 text-overline text-brand-text uppercase">
            <Music className="size-3.5" /> {t({ en: "Sound", km: "សំឡេង" })}
          </p>
          {s ? (
            <>
              <h1 className="mt-1 text-h1 break-words">{s.title}</h1>
              <p lang={locale} className="mt-1.5 text-body-s text-muted-foreground">
                {[
                  s.artistName,
                  s.durationMs ? duration(s.durationMs) : null,
                  t({ en: `Used in ${fullNumber(s.useCount)} clips`, km: `ប្រើក្នុងក្លីប ${fullNumber(s.useCount)}` }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          ) : (
            <div className="mt-2 flex flex-col gap-2" aria-busy="true">
              <Skeleton className="h-8 w-56 rounded-full" />
              <Skeleton className="h-3.5 w-40 rounded-full" />
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button asChild className="press">
              <Link href={`/clips/upload?sound=${id}`}>
                <SquarePlay /> {t({ en: "Use this sound", km: "ប្រើសំឡេងនេះ" })}
              </Link>
            </Button>
            <ShareDialog url={`/sounds/${id}`} title={s?.title ?? "Sound"}>
              <Button
                variant="secondary"
                size="icon"
                aria-label={t({ en: "Share sound", km: "ចែករំលែកសំឡេង" })}
                className="press bg-subtle text-foreground"
              >
                <Send />
              </Button>
            </ShareDialog>
          </div>
        </div>
      </section>
      <h2 lang={locale} className="mt-8 text-title-l">
        {t({ en: "Clips with this sound", km: "ក្លីបដែលប្រើសំឡេងនេះ" })}
      </h2>
      <SoundClips id={id} />
    </>
  )
}

function SoundClips({ id }: { id: string }) {
  const list = useCursorList<ReelResponse>(["sound-reels", id], (cursor) => api.sounds.reels(id, { cursor, limit: 16 }))
  const firstLoad = useFirstLoad(!list.isLoading && list.items.length > 0)
  if (list.isLoading) return <GridSkeleton count={8} tall />
  if (list.error && list.items.length === 0)
    return <InlineError className="mt-4" error={list.error} onRetry={() => void list.refresh()} />
  if (list.items.length === 0)
    return (
      <GridEmpty
        text={{ en: "No clips use this sound yet. Be the first!", km: "មិនទាន់មានក្លីបប្រើសំឡេងនេះទេ។ ធ្វើជាអ្នកដំបូង!" }}
      />
    )
  return (
    <>
      <ReelGrid reels={list.items} firstLoad={firstLoad} />
      <ListFooter list={list} skeleton={<GridSkeleton count={4} tall />} />
    </>
  )
}
