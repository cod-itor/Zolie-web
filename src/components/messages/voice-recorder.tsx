"use client"

/**
 * Voice note recorder (MediaRecorder). Loaded with next/dynamic only when someone taps the mic.
 * The backend accepts audio/mp4, audio/ogg, audio/aac and audio/mpeg (no webm), so we pick the
 * first of those this browser can record and strip codec parameters from the file type.
 */
import { useEffect, useRef, useState } from "react"
import { Send, Square, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { duration } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

const MAX_MS = 3 * 60_000
const CANDIDATES = [
  { mime: "audio/mp4", ext: "m4a" },
  { mime: "audio/ogg;codecs=opus", ext: "ogg" },
  { mime: "audio/ogg", ext: "ogg" },
  { mime: "audio/aac", ext: "aac" },
  { mime: "audio/mpeg", ext: "mp3" },
]

export function pickVoiceFormat() {
  if (typeof MediaRecorder === "undefined") return null
  return CANDIDATES.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? null
}

export default function VoiceRecorder({
  onDone,
  onCancel,
  onError,
}: {
  onDone: (file: File, durationMs: number) => void
  onCancel: () => void
  onError: (message: string) => void
}) {
  const { t } = useLocale()
  const [elapsed, setElapsed] = useState(0)
  const [live, setLive] = useState(false)
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const discard = useRef(false)

  useEffect(() => {
    // Reset per run: a StrictMode re-mount must not inherit the previous run's "discard"
    discard.current = false
    chunks.current = []
    const fmt = pickVoiceFormat()
    if (!fmt) {
      onError(t({ en: "This browser can’t record voice notes.", km: "កម្មវិធីរុករកនេះមិនអាចថតសំឡេងបានទេ។" }))
      return
    }
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setInterval> | undefined
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((tr) => tr.stop())
        stream = s
        const r = new MediaRecorder(s, { mimeType: fmt.mime })
        rec.current = r
        r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
        r.onstop = () => {
          stream?.getTracks().forEach((tr) => tr.stop())
          clearInterval(timer)
          if (discard.current) return
          const ms = Date.now() - started.current
          const base = fmt.mime.split(";")[0]
          const file = new File([new Blob(chunks.current, { type: base })], `voice-${Date.now()}.${fmt.ext}`, {
            type: base,
          })
          onDone(file, ms)
        }
        started.current = Date.now()
        r.start(250)
        setLive(true)
        timer = setInterval(() => {
          const ms = Date.now() - started.current
          setElapsed(ms)
          if (ms >= MAX_MS && r.state === "recording") r.stop()
        }, 200)
      })
      .catch(() => onError(t({ en: "Allow microphone access to record.", km: "សូមអនុញ្ញាតមីក្រូហ្វូនដើម្បីថត។" })))
    return () => {
      cancelled = true
      clearInterval(timer)
      discard.current = true
      if (rec.current?.state === "recording") rec.current.stop()
      stream?.getTracks().forEach((tr) => tr.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex h-11 min-w-0 flex-1 animate-fade-in items-center gap-2 rounded-full bg-danger-soft pr-1 pl-2">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t({ en: "Discard recording", km: "បោះបង់ការថត" })}
        onClick={() => {
          discard.current = true
          if (rec.current?.state === "recording") rec.current.stop()
          onCancel()
        }}
      >
        <Trash2 />
      </Button>
      <span className="size-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" />
      <span className="flex-1 text-label-m text-danger tabular-nums" aria-live="polite">
        {duration(elapsed)} / {duration(MAX_MS)}
      </span>
      <Button
        type="button"
        size="icon-sm"
        aria-label={t({ en: "Stop and send", km: "បញ្ឈប់ ហើយផ្ញើ" })}
        disabled={!live}
        onClick={() => rec.current?.state === "recording" && rec.current.stop()}
      >
        {elapsed > 0 ? <Send /> : <Square />}
      </Button>
    </div>
  )
}
