"use client"

/**
 * Host / edit an event with a live preview (Figma: Host event · Desktop / Mobile).
 * Create: POST /events. Edit: PATCH /events/{id} (only for my own events).
 * Cover: uploadMedia(file, "event") with progress → coverMediaId. Place: GET /places?q= (popular first).
 */
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { ArrowLeft, Check, Clock, Globe, ImagePlus, Loader2, MapPin, Search, Users, X } from "lucide-react"
import { toast } from "sonner"

import { TextField } from "@/components/auth/fields"
import { EmptyState } from "@/components/shared/bits"
import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useApi, useInvalidate } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { uploadMedia } from "@/lib/api/upload"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { EventCategory, EventRequest, EventResponse, PlaceResponse } from "@/types/api"

import { EventCover } from "./event-card"
import {
  CATEGORIES,
  categoryOf,
  eventDate,
  eventKey,
  fetchEvent,
  fromLocalInput,
  placeName,
  toLocalInput,
} from "./event-utils"

/** /events/[id]/edit: loads the event, then the same form in edit mode. */
export function EditEventView() {
  const { id } = useParams<{ id: string }>()
  const { t } = useLocale()
  const { data, error, mutate } = useApi(eventKey(id), fetchEvent(id))
  if (error && !data) return <InlineError error={error} onRetry={() => void mutate()} />
  if (!data) return <Skeleton className="h-[640px] rounded-[28px]" />
  if (!data.isMine) {
    return (
      <div className="rounded-[28px] border border-line bg-surface">
        <EmptyState
          icon={<X />}
          title={t({ en: "You can’t edit this event", km: "អ្នកមិនអាចកែព្រឹត្តិការណ៍នេះទេ" })}
          description={t({ en: "Only the host can change it.", km: "មានតែម្ចាស់ទេដែលអាចកែវាបាន។" })}
          action={
            <Button asChild>
              <Link href={`/events/${id}`}>{t({ en: "Back to event", km: "ត្រឡប់ទៅព្រឹត្តិការណ៍" })}</Link>
            </Button>
          }
        />
      </div>
    )
  }
  return <HostEventForm event={data} />
}

interface Draft {
  title: string
  category: EventCategory
  startsAt: string
  endsAt: string
  place: PlaceResponse | null
  venueName: string
  description: string
  isFree: boolean
  priceNote: string
  visibility: "public" | "followers"
  showGuestList: boolean
}

const fromEvent = (e?: EventResponse): Draft => ({
  title: e?.title ?? "",
  category: e?.category ?? "community",
  startsAt: toLocalInput(e?.startsAt),
  endsAt: toLocalInput(e?.endsAt),
  place: e?.place ?? null,
  venueName: e?.venueName ?? "",
  description: e?.description ?? "",
  isFree: e?.isFree ?? true,
  priceNote: e?.priceNote ?? "",
  visibility: e?.visibility ?? "public",
  showGuestList: e?.showGuestList ?? true,
})

type Errors = Partial<Record<"title" | "startsAt" | "endsAt" | "priceNote" | "description", string>>

export function HostEventForm({ event }: { event?: EventResponse }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const invalidate = useInvalidate()
  const editing = !!event
  const [d, setD] = useState<Draft>(() => fromEvent(event))
  const [errors, setErrors] = useState<Errors>({})
  const [cover, setCover] = useState<{ mediaId: string | null; url: string | null }>({
    mediaId: null,
    url: event?.coverUrl ?? null,
  })
  const [progress, setProgress] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const upload = useRef<AbortController | null>(null)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))

  useEffect(() => () => upload.current?.abort(), [])

  async function pickCover(file: File) {
    upload.current?.abort()
    const ctrl = new AbortController()
    upload.current = ctrl
    setProgress(0)
    try {
      const res = await uploadMedia(file, "event", { onProgress: setProgress, signal: ctrl.signal })
      setCover({ mediaId: res.mediaId, url: res.previewUrl })
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") {
        toast.error(t({ en: "Couldn’t upload the cover", km: "មិនអាចផ្ទុករូបគម្របបានទេ" }), {
          description: errorMessage(e, locale),
        })
      }
    } finally {
      if (upload.current === ctrl) setProgress(null)
    }
  }

  function validate(): Errors {
    const e: Errors = {}
    if (d.title.trim().length < 3) e.title = t({ en: "Give it a name (3+ characters)", km: "ដាក់ឈ្មោះ (៣ តួអក្សរឡើង)" })
    if (d.title.length > 120) e.title = t({ en: "Up to 120 characters", km: "យ៉ាងច្រើន ១២០ តួអក្សរ" })
    const start = fromLocalInput(d.startsAt)
    const end = fromLocalInput(d.endsAt)
    if (!start) e.startsAt = t({ en: "Pick a start time", km: "ជ្រើសម៉ោងចាប់ផ្តើម" })
    else if (Date.parse(start) < Date.now() && (!editing || start !== event?.startsAt))
      e.startsAt = t({ en: "It has to start in the future", km: "ត្រូវចាប់ផ្តើមនៅពេលអនាគត" })
    if (start && end) {
      const len = Date.parse(end) - Date.parse(start)
      if (len <= 0) e.endsAt = t({ en: "End after it starts", km: "ត្រូវបញ្ចប់ក្រោយពេលចាប់ផ្តើម" })
      else if (len > 30 * 86_400_000) e.endsAt = t({ en: "Events can last up to 30 days", km: "យ៉ាងយូរ ៣០ ថ្ងៃ" })
    }
    if (!d.isFree && d.priceNote.length > 80) e.priceNote = t({ en: "Up to 80 characters", km: "យ៉ាងច្រើន ៨០ តួអក្សរ" })
    if (d.description.length > 2000) e.description = t({ en: "Up to 2,000 characters", km: "យ៉ាងច្រើន ២០០០ តួអក្សរ" })
    return e
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      document.getElementById(`ev-${Object.keys(e)[0]}`)?.focus()
      return
    }
    const body: EventRequest = {
      title: d.title.trim(),
      category: d.category,
      startsAt: fromLocalInput(d.startsAt)!,
      ...(d.endsAt ? { endsAt: fromLocalInput(d.endsAt) } : {}),
      ...(d.place ? { placeId: d.place.id } : {}),
      venueName: d.venueName.trim(),
      description: d.description.trim(),
      isFree: d.isFree,
      priceNote: d.isFree ? "" : d.priceNote.trim(),
      visibility: d.visibility,
      showGuestList: d.showGuestList,
      ...(cover.mediaId ? { coverMediaId: cover.mediaId } : {}),
    }
    setSubmitting(true)
    try {
      const saved = editing ? await api.events.update(event.id, body) : await api.events.create(body)
      void mutate(eventKey(saved.id), saved, { revalidate: false })
      void invalidate("events")
      toast.success(
        editing
          ? t({ en: "Changes saved", km: "បានរក្សាទុក" })
          : t({ en: "Your event is live 🎉", km: "ព្រឹត្តិការណ៍របស់អ្នកបានផ្សាយ 🎉" }),
      )
      router.push(`/events/${saved.id}`)
    } catch (err) {
      toast.error(t({ en: "Couldn’t save the event", km: "មិនអាចរក្សាទុកព្រឹត្តិការណ៍បានទេ" }), {
        description: errorMessage(err, locale),
      })
      setSubmitting(false)
    }
  }

  const preview: Pick<EventResponse, "coverUrl" | "category"> = { coverUrl: cover.url, category: d.category }
  const start = fromLocalInput(d.startsAt)
  const pd = start ? eventDate(start, locale) : null
  const uploading = progress !== null

  return (
    <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
      <form onSubmit={submit} noValidate className="min-w-0 flex-1">
        <div className="mb-5 flex items-center gap-3">
          <Link
            href={editing ? `/events/${event.id}` : "/events"}
            aria-label={t({ en: "Back", km: "ត្រឡប់" })}
            className="hidden size-10 items-center justify-center rounded-full hover:bg-subtle md:flex"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 lang={locale} className="hidden text-h2 md:block">
            {editing ? t({ en: "Edit event", km: "កែព្រឹត្តិការណ៍" }) : t({ en: "Host an event", km: "រៀបចំព្រឹត្តិការណ៍" })}
          </h1>
        </div>
        <div className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative aspect-[16/6] overflow-hidden rounded-[20px] bg-subtle outline-none focus-visible:shadow-focus"
          >
            {cover.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview or presigned URL
              <img src={cover.url} alt="" className="absolute inset-0 size-full object-cover" />
            ) : (
              <EventCover event={preview} sizes="600px" />
            )}
            <span
              lang={locale}
              className={cn(
                "absolute inset-0 flex items-center text-label-m text-white opacity-90 transition-opacity duration-standard group-hover:opacity-100",
                // No photo yet: label sits at the bottom so the category emoji in the middle stays visible
                cover.url || uploading
                  ? "flex-col justify-center gap-1 bg-black/35"
                  : "items-end justify-center gap-2 bg-gradient-to-t from-black/45 via-transparent to-transparent pb-3 [&>svg]:size-5",
              )}
            >
              {uploading ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
              {uploading
                ? t({ en: "Uploading…", km: "កំពុងផ្ទុក…" })
                : cover.url
                  ? t({ en: "Change cover · 16:9 works best", km: "ប្តូររូបគម្រប · 16:9 ល្អបំផុត" })
                  : t({ en: "Add a cover photo", km: "បន្ថែមរូបគម្រប" })}
            </span>
            {uploading && (
              <Progress value={(progress ?? 0) * 100} className="absolute inset-x-4 bottom-3 h-1.5 w-auto" />
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            className="sr-only"
            aria-label={t({ en: "Event cover", km: "រូបគម្របព្រឹត្តិការណ៍" })}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ""
              if (f) void pickCover(f)
            }}
          />

          <TextField
            id="ev-title"
            label={t({ en: "Event name", km: "ឈ្មោះព្រឹត្តិការណ៍" })}
            value={d.title}
            maxLength={120}
            onChange={(e) => set("title", e.target.value)}
            error={errors.title}
          />

          <fieldset>
            <legend lang={locale} className="mb-2 text-label-m">
              {t({ en: "Category", km: "ប្រភេទ" })}
            </legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  lang={locale}
                  aria-pressed={d.category === c.id}
                  onClick={() => set("category", c.id)}
                  className={cn(
                    "flex h-10 press items-center gap-2 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                    d.category === c.id
                      ? "border-primary/50 bg-brand-soft text-on-soft"
                      : "border-line-default hover:bg-subtle",
                  )}
                >
                  <span aria-hidden="true">{c.emoji}</span> {t(c.label)}
                  {d.category === c.id && <Check className="size-4 animate-pop" />}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="ev-startsAt"
              label={t({ en: "Starts (Phnom Penh time)", km: "ចាប់ផ្តើម (ម៉ោងភ្នំពេញ)" })}
              type="datetime-local"
              value={d.startsAt}
              onChange={(e) => set("startsAt", e.target.value)}
              error={errors.startsAt}
            />
            <TextField
              id="ev-endsAt"
              label={t({ en: "Ends (optional)", km: "បញ្ចប់ (ស្រេចចិត្ត)" })}
              type="datetime-local"
              value={d.endsAt}
              min={d.startsAt || undefined}
              onChange={(e) => set("endsAt", e.target.value)}
              error={errors.endsAt}
            />
          </div>

          <PlacePicker value={d.place} onChange={(p) => set("place", p)} locked={editing && !!event?.place} />

          <TextField
            id="ev-venue"
            label={t({ en: "Venue or meeting point (optional)", km: "ទីកន្លែង ឬចំណុចជួប (ស្រេចចិត្ត)" })}
            value={d.venueName}
            maxLength={120}
            onChange={(e) => set("venueName", e.target.value)}
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="ev-description" lang={locale} className="text-label-m">
              {t({ en: "Description", km: "ការពិពណ៌នា" })}
            </label>
            <Textarea
              id="ev-description"
              rows={4}
              maxLength={2000}
              aria-invalid={!!errors.description}
              className="bg-subtle"
              value={d.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder={t({ en: "What should people expect?", km: "តើមនុស្សគួររំពឹងអ្វី?" })}
            />
            <p className="text-right text-caption text-faint tabular-nums">{d.description.length} / 2000</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <label className="flex items-center justify-between gap-3 rounded-[14px] bg-subtle px-4 py-3">
              <span lang={locale}>
                <span className="block text-title-s">{t({ en: "Free event", km: "ឥតគិតថ្លៃ" })}</span>
                <span className="block text-caption text-faint">
                  {t({ en: "Turn off to add a price note", km: "បិទដើម្បីបន្ថែមតម្លៃ" })}
                </span>
              </span>
              <Switch checked={d.isFree} onCheckedChange={(v) => set("isFree", v)} />
            </label>
            <div className="collapsible" data-collapsed={d.isFree}>
              <div className="min-h-0 overflow-hidden p-1">
                <TextField
                  id="ev-priceNote"
                  label={t({ en: "Price note", km: "តម្លៃ" })}
                  placeholder="$5 · includes a drink"
                  value={d.priceNote}
                  maxLength={80}
                  onChange={(e) => set("priceNote", e.target.value)}
                  error={errors.priceNote}
                  tabIndex={d.isFree ? -1 : undefined}
                />
              </div>
            </div>
          </div>

          <fieldset>
            <legend lang={locale} className="mb-2 text-label-m">
              {t({ en: "Who can see it", km: "អ្នកណាអាចមើលឃើញ" })}
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["public", { en: "Public", km: "សាធារណៈ" }, Globe],
                  ["followers", { en: "Followers", km: "អ្នកតាមដាន" }, Users],
                ] as const
              ).map(([v, l, Icon]) => (
                <label
                  key={v}
                  lang={locale}
                  className={cn(
                    "flex h-12 cursor-pointer items-center gap-2.5 rounded-[14px] border px-4 text-title-s transition-colors duration-micro has-focus-visible:shadow-focus",
                    d.visibility === v ? "border-primary bg-brand-soft" : "border-line-default",
                  )}
                >
                  <Icon className="size-5" /> {t(l)}
                  <input
                    type="radio"
                    name="visibility"
                    value={v}
                    checked={d.visibility === v}
                    onChange={() => set("visibility", v)}
                    className="ml-auto size-5 accent-[var(--zo-brand-primary)]"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <label lang={locale} className="flex items-center justify-between gap-3 text-body-m">
            {t({ en: "Show the guest list to everyone", km: "បង្ហាញបញ្ជីភ្ញៀវដល់អ្នកទាំងអស់" })}
            <Switch checked={d.showGuestList} onCheckedChange={(v) => set("showGuestList", v)} />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" className="press" onClick={() => router.back()} lang={locale}>
            {t({ en: "Cancel", km: "បោះបង់" })}
          </Button>
          <Button type="submit" disabled={submitting || uploading} className="press" lang={locale}>
            {submitting ? <Loader2 className="animate-spin" /> : <Check />}
            {editing ? t({ en: "Save changes", km: "រក្សាទុក" }) : t({ en: "Publish event", km: "ផ្សាយព្រឹត្តិការណ៍" })}
          </Button>
        </div>
      </form>

      <aside aria-label={t({ en: "Preview", km: "មើលជាមុន" })} className="w-full xl:sticky xl:top-7 xl:w-[300px]">
        <h2 lang={locale} className="mb-3 text-title-m">
          {t({ en: "Preview", km: "មើលជាមុន" })}
        </h2>
        <div className="rounded-[24px] border border-line bg-surface p-2 pb-3">
          <div className="relative aspect-[253/143] overflow-hidden rounded-[18px] bg-subtle">
            {cover.url ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview
              <img src={cover.url} alt="" className="absolute inset-0 size-full object-cover" />
            ) : (
              <EventCover event={preview} sizes="300px" />
            )}
            {pd && (
              <span className="absolute top-2.5 left-2.5 flex w-11 animate-pop flex-col items-center rounded-[12px] bg-white py-1 leading-none text-ink">
                <span className="text-[10px] font-bold tracking-[0.08em] text-brand">{pd.month}</span>
                <span className="text-[19px] leading-6 font-extrabold">{pd.day}</span>
              </span>
            )}
            <span
              lang={locale}
              className="absolute top-2.5 right-2.5 rounded-full bg-black/55 px-2.5 py-1 text-label-s text-white"
            >
              {t(categoryOf(d.category).label)}
            </span>
          </div>
          <div lang={locale} className="flex flex-col gap-1.5 px-1.5 pt-3">
            <p className="text-title-l">{d.title || t({ en: "Your event name", km: "ឈ្មោះព្រឹត្តិការណ៍" })}</p>
            <p className="flex items-center gap-2 text-body-s text-muted-foreground">
              <Clock className="size-3.5" /> {pd ? `${pd.label} · ${pd.time}` : t({ en: "Pick a date", km: "ជ្រើសថ្ងៃ" })}
            </p>
            <p className="flex items-center gap-2 text-body-s text-muted-foreground">
              <MapPin className="size-3.5" />
              <span className="truncate">
                {[d.venueName.trim(), placeName(d.place, locale)].filter(Boolean).join(", ") ||
                  t({ en: "Add a place", km: "បន្ថែមទីកន្លែង" })}{" "}
                · {d.isFree ? t({ en: "Free", km: "ឥតគិតថ្លៃ" }) : d.priceNote || t({ en: "Paid", km: "បង់ប្រាក់" })}
              </span>
            </p>
          </div>
        </div>
        <section lang={locale} className="mt-4 rounded-[20px] bg-subtle p-4 text-body-s text-muted-foreground">
          <h3 className="text-title-s text-foreground">
            {t({ en: "Tips for a great event", km: "គន្លឹះសម្រាប់ព្រឹត្តិការណ៍ល្អ" })}
          </h3>
          <ul className="mt-2 list-disc pl-4">
            <li>{t({ en: "A bright cover photo gets more RSVPs", km: "រូបគម្របភ្លឺទទួលបានការឆ្លើយតបច្រើន" })}</li>
            <li>{t({ en: "Add the exact meeting point", km: "បន្ថែមចំណុចជួបឱ្យច្បាស់" })}</li>
            <li>{t({ en: "Write the price clearly, even if it’s free", km: "សរសេរតម្លៃឱ្យច្បាស់" })}</li>
          </ul>
        </section>
      </aside>
    </div>
  )
}

/** Place search: popular places first (GET /places/popular), then GET /places?q= as you type. */
function PlacePicker({
  value,
  onChange,
  locked,
}: {
  value: PlaceResponse | null
  onChange: (p: PlaceResponse | null) => void
  /** The API can change a place but not clear it (PATCH ignores nulls) */
  locked?: boolean
}) {
  const { t, locale } = useLocale()
  const [q, setQ] = useState("")
  const [debounced, setDebounced] = useState("")
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(id)
  }, [q])
  const popular = useApi(open ? keys.popularPlaces : null, () => api.places.popular())
  const found = useApi(open && debounced ? ["places-search", debounced] : null, () => api.places.search(debounced))
  const options = useMemo(
    () => (debounced ? (found.data ?? []) : (popular.data ?? [])).slice(0, 8),
    [debounced, found.data, popular.data],
  )
  const loading = debounced ? found.isLoading : popular.isLoading

  return (
    <div className="flex flex-col gap-2">
      <span id="place-label" lang={locale} className="text-label-m">
        {t({ en: "Place", km: "ទីកន្លែង" })}
      </span>
      {value ? (
        <div className="flex h-12 animate-scale-in items-center gap-2.5 rounded-md border border-primary/40 bg-brand-soft px-4">
          <MapPin className="size-5 text-brand-text" />
          <span lang={locale} className="flex-1 truncate text-body-l">
            {placeName(value, locale)}
          </span>
          <button
            type="button"
            onClick={() => {
              if (locked) setOpen(true)
              onChange(null)
            }}
            aria-label={t({ en: "Change place", km: "ប្តូរទីកន្លែង" })}
            className="flex size-8 items-center justify-center rounded-full hover:bg-surface"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="flex h-12 items-center gap-2.5 rounded-md border border-line bg-subtle px-4 focus-within:border-primary focus-within:bg-surface focus-within:shadow-focus">
            <Search className="size-5 text-muted-foreground" />
            <input
              aria-labelledby="place-label"
              role="combobox"
              aria-expanded={open}
              aria-controls="place-options"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              placeholder={t({ en: "City, province or landmark", km: "ទីក្រុង ខេត្ត ឬទីតាំង" })}
              className="h-full min-w-0 flex-1 bg-transparent text-body-l outline-none placeholder:text-faint"
            />
            {loading && <Loader2 className="size-4 animate-spin text-faint" />}
          </div>
          {open && (
            <ul
              id="place-options"
              role="listbox"
              className="absolute inset-x-0 top-[calc(100%+6px)] z-20 max-h-64 animate-scale-in overflow-y-auto rounded-[16px] border border-line bg-surface p-1 shadow-lg"
            >
              {options.length === 0 && !loading ? (
                <li lang={locale} className="px-3 py-2.5 text-body-s text-muted-foreground">
                  {t({ en: "No places found", km: "រកមិនឃើញទីកន្លែង" })}
                </li>
              ) : (
                options.map((p) => (
                  <li key={p.id} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onChange(p)
                        setQ("")
                        setOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-left hover:bg-subtle"
                    >
                      <MapPin className="size-4 text-muted-foreground" />
                      <span lang={locale} className="flex-1 truncate text-body-m">
                        {placeName(p, locale)}
                      </span>
                      <span className="text-caption text-faint">{p.type}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}
      <p lang={locale} className="text-caption text-faint">
        {t({ en: "Pick from places so it shows up when people filter by place", km: "ជ្រើសពីបញ្ជីទីកន្លែង" })}
      </p>
    </div>
  )
}
