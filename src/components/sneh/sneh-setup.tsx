"use client"

/**
 * Sneh profile setup / edit, one step at a time (?step=about|photos|prompts|preferences|location).
 *   about       → PUT /dating/profile (creates the profile; a full replace, so every field is sent)
 *   photos      → uploadMedia(file, "dating") + PUT /dating/profile/photos {mediaIds} (order = position)
 *   prompts     → GET /dating/prompts + PUT /dating/profile/prompts {answers}
 *   preferences → GET/PUT /dating/preferences
 *   location    → browser geolocation → PUT /dating/location
 * New profiles walk through every step; editing (from /sneh/profile) saves one step and goes back.
 */
import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useSWRConfig } from "swr"
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Star, X } from "lucide-react"
import { toast } from "sonner"

import { InlineError } from "@/components/shared/data-states"
import { RemoteImage } from "@/components/shared/remote-image"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/lib/api"
import { errorMessage, hasCode } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { uploadMedia } from "@/lib/api/upload"
import { hasKhmer } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingProfileResponse, Gender, LookingFor } from "@/types/api"

import { GENDERS, LOOKING_FOR, MAX_PHOTOS, MAX_PROMPT_ANSWER, MAX_PROMPTS, interestName, snehKeys } from "./sneh-data"
import { LocationPrompt } from "./sneh-dialogs"
import { fetchDatingProfile } from "./sneh-status"

const STEPS = ["about", "photos", "prompts", "preferences", "location"] as const
type Step = (typeof STEPS)[number]

const TITLES: Record<Step, Copy> = {
  about: { en: "About you", km: "អំពីអ្នក" },
  photos: { en: "Add your photos", km: "បន្ថែមរូបថតរបស់អ្នក" },
  prompts: { en: "Answer up to 3 prompts", km: "ឆ្លើយសំណួររហូតដល់ ៣" },
  preferences: { en: "Who would you like to meet?", km: "តើអ្នកចង់ជួបនរណា?" },
  location: { en: "Your area", km: "តំបន់របស់អ្នក" },
}

export function SnehSetup() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const params = useSearchParams()
  const profile = useApi(snehKeys.profile, fetchDatingProfile, { shouldRetryOnError: false })
  const missing = hasCode(profile.error, "DATING_PROFILE_REQUIRED", "NOT_FOUND")
  const exists = !!profile.data
  const asked = STEPS.find((s) => s === params.get("step")) ?? "about"
  // A new profile starts with "about" (the other endpoints need the profile to exist)
  const step: Step = exists ? asked : "about"
  // ?step= from the profile page = edit one thing; otherwise walk through every step
  const editing = exists && params.has("step") && params.get("flow") !== "new"
  const index = STEPS.indexOf(step)

  const go = (s: Step | "done") => {
    if (s === "done") {
      router.push(editing ? "/sneh/profile" : "/sneh")
      return
    }
    router.replace(`/sneh/setup?step=${s}${editing ? "" : "&flow=new"}`, { scroll: false })
  }
  const next = () => (editing ? go("done") : go(STEPS[index + 1] ?? "done"))

  if (!exists && !missing) {
    if (profile.error) return <InlineError error={profile.error} onRetry={() => void profile.mutate()} />
    return <Skeleton className="h-[640px] rounded-[32px]" />
  }

  return (
    <div className="rounded-[32px] border border-line bg-surface p-5 shadow-sm max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:p-0 max-sm:shadow-none md:p-8">
      {!editing && (
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-valuenow={index + 1}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-label={t({ en: `Step ${index + 1} of ${STEPS.length}`, km: `ជំហាន ${index + 1} នៃ ${STEPS.length}` })}
        >
          {STEPS.map((s, i) => (
            <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
              <span
                className="block h-full origin-left rounded-full bg-pink transition-transform duration-large ease-enter"
                style={{ transform: `scaleX(${i <= index ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>
      )}
      {!editing && (
        <p
          lang={locale}
          className="mt-4 text-overline text-muted-foreground uppercase [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
        >
          {t({ en: `Step ${index + 1} of ${STEPS.length}`, km: `ជំហាន ${index + 1} នៃ ${STEPS.length}` })}
        </p>
      )}
      <h1 lang={locale} className="mt-1 text-h2">
        {t(TITLES[step])}
      </h1>
      <div key={step} className="animate-enter">
        {step === "about" && <AboutStep profile={profile.data ?? null} onSaved={next} editing={editing} />}
        {step === "photos" && profile.data && (
          <PhotosStep
            profile={profile.data}
            onSaved={next}
            editing={editing}
            onBack={() => go(editing ? "done" : "about")}
          />
        )}
        {step === "prompts" && profile.data && (
          <PromptsStep
            profile={profile.data}
            onSaved={next}
            editing={editing}
            onBack={() => go(editing ? "done" : "photos")}
          />
        )}
        {step === "preferences" && (
          <PreferencesStep onSaved={next} editing={editing} onBack={() => go(editing ? "done" : "prompts")} />
        )}
        {step === "location" && (
          <div className="mt-6">
            <LocationPrompt compact onDone={() => go("done")} />
            <div className="mt-6 flex justify-between gap-2">
              <Button variant="outline" onClick={() => go(editing ? "done" : "preferences")} lang={locale}>
                <ArrowLeft /> {t({ en: "Back", km: "ត្រឡប់" })}
              </Button>
              <Button variant="ghost" onClick={() => go("done")} lang={locale}>
                {t({ en: "Later", km: "ពេលក្រោយ" })}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Footer({
  busy,
  disabled,
  editing,
  onBack,
  backLabel,
}: {
  busy: boolean
  disabled?: boolean
  editing: boolean
  onBack?: () => void
  backLabel?: string
}) {
  const { t, locale } = useLocale()
  return (
    <div className="mt-8 flex justify-end gap-2">
      {onBack && (
        <Button type="button" variant="outline" onClick={onBack} lang={locale}>
          {backLabel ?? (editing ? t({ en: "Cancel", km: "បោះបង់" }) : t({ en: "Back", km: "ត្រឡប់" }))}
        </Button>
      )}
      <Button type="submit" disabled={busy || disabled} className="press" lang={locale}>
        {busy ? <Loader2 className="animate-spin" /> : editing ? <Check /> : null}
        {editing ? t({ en: "Save", km: "រក្សាទុក" }) : t({ en: "Next", km: "បន្ទាប់" })}
        {!editing && !busy && <ArrowRight />}
      </Button>
    </div>
  )
}

function useSaver() {
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  async function save(fn: () => Promise<unknown>, after: () => void) {
    setBusy(true)
    try {
      await fn()
      after()
    } catch (e) {
      toast.error(t({ en: "Couldn’t save", km: "មិនអាចរក្សាទុកបានទេ" }), { description: errorMessage(e, locale) })
    } finally {
      setBusy(false)
    }
  }
  return { busy, save }
}

// ── About ──────────────────────────────────────────────────────────────

function AboutStep({
  profile,
  onSaved,
  editing,
}: {
  profile: DatingProfileResponse | null
  onSaved: () => void
  editing: boolean
}) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const interests = useApi(snehKeys.interests, () => api.interests.all())
  const { busy, save } = useSaver()
  const [gender, setGender] = useState<Gender | null>(profile?.gender ?? null)
  const [looking, setLooking] = useState<LookingFor | null>(profile?.lookingFor ?? null)
  const [bio, setBio] = useState(profile?.bio ?? "")
  const [occupation, setOccupation] = useState(profile?.occupation ?? "")
  const [education, setEducation] = useState(profile?.education ?? "")
  const [city, setCity] = useState(profile?.city ?? "")
  const [picked, setPicked] = useState<number[]>(profile?.interests.map((i) => i.id) ?? [])
  const [show, setShow] = useState({
    showAge: profile?.showAge ?? true,
    showCity: profile?.showCity ?? true,
    showEducation: profile?.showEducation ?? true,
    showOccupation: profile?.showOccupation ?? true,
    showDistance: profile?.showDistance ?? true,
  })

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!gender) return
    void save(async () => {
      const res = await api.dating.saveProfile({
        gender,
        ...(looking ? { lookingFor: looking } : {}),
        bio: bio.trim(),
        occupation: occupation.trim(),
        education: education.trim(),
        city: city.trim(),
        interestIds: picked,
        ...show,
      })
      await mutate(snehKeys.profile, res, { revalidate: false })
      void mutate(snehKeys.eligibility)
    }, onSaved)
  }

  const field =
    "h-12 w-full rounded-md border border-line bg-subtle px-4 text-body-l outline-none focus:border-primary focus:bg-surface focus:shadow-focus"
  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-6">
      <Choice
        label={{ en: "I am", km: "ខ្ញុំជា" }}
        options={GENDERS.map((g) => ({ id: g.id, label: g.label }))}
        value={gender}
        onChange={(v) => setGender(v as Gender)}
        required
      />
      <Choice
        label={{ en: "Looking for", km: "កំពុងស្វែងរក" }}
        options={LOOKING_FOR}
        value={looking}
        onChange={(v) => setLooking(looking === v ? null : (v as LookingFor))}
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="sneh-bio" lang={locale} className="text-label-m">
          {t({ en: "Bio", km: "ជីវប្រវត្តិ" })}
        </label>
        <Textarea
          id="sneh-bio"
          rows={3}
          maxLength={500}
          value={bio}
          lang={hasKhmer(bio) ? "km" : undefined}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t({ en: "A line or two about you, in Khmer or English", km: "មួយ ឬពីរបន្ទាត់អំពីអ្នក" })}
          className="bg-subtle"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["sneh-occ", { en: "Work", km: "ការងារ" }, occupation, setOccupation, 100],
            ["sneh-edu", { en: "Education", km: "ការសិក្សា" }, education, setEducation, 100],
            ["sneh-city", { en: "City", km: "ទីក្រុង" }, city, setCity, 80],
          ] as const
        ).map(([id, label, value, setter, max]) => (
          <div key={id} className="flex flex-col gap-2">
            <label htmlFor={id} lang={locale} className="text-label-m">
              {t(label)}
            </label>
            <input id={id} className={field} value={value} maxLength={max} onChange={(e) => setter(e.target.value)} />
          </div>
        ))}
      </div>
      <fieldset>
        <legend lang={locale} className="mb-2 text-label-m">
          {t({ en: "Interests", km: "ចំណាប់អារម្មណ៍" })} <span className="text-faint">· {picked.length}</span>
        </legend>
        {interests.isLoading ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 10 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-full" />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {interests.data?.map((i) => {
              const on = picked.includes(i.id)
              return (
                <button
                  key={i.id}
                  type="button"
                  lang={locale}
                  aria-pressed={on}
                  onClick={() =>
                    setPicked((p) => (on ? p.filter((x) => x !== i.id) : p.length < 30 ? [...p, i.id] : p))
                  }
                  className={cn(
                    "flex h-9 press items-center gap-1.5 rounded-full border px-3.5 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                    on ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
                  )}
                >
                  {interestName(i, locale)} {on && <Check className="size-3.5 animate-pop" />}
                </button>
              )
            })}
          </div>
        )}
      </fieldset>
      <fieldset className="rounded-[20px] bg-subtle p-4">
        <legend lang={locale} className="sr-only">
          {t({ en: "What others can see", km: "អ្វីដែលអ្នកដទៃអាចមើលឃើញ" })}
        </legend>
        <p lang={locale} className="mb-2 text-title-s">
          {t({ en: "Show on my card", km: "បង្ហាញលើកាតរបស់ខ្ញុំ" })}
        </p>
        {(
          [
            ["showAge", { en: "My age", km: "អាយុ" }],
            ["showDistance", { en: "Distance range", km: "ចន្លោះចម្ងាយ" }],
            ["showCity", { en: "My city", km: "ទីក្រុង" }],
            ["showOccupation", { en: "My work", km: "ការងារ" }],
            ["showEducation", { en: "My education", km: "ការសិក្សា" }],
          ] as const
        ).map(([k, label]) => (
          <label key={k} lang={locale} className="flex items-center justify-between py-1.5 text-body-m">
            {t(label)}
            <Switch checked={show[k]} onCheckedChange={(v) => setShow((s) => ({ ...s, [k]: v }))} />
          </label>
        ))}
      </fieldset>
      <Footer
        busy={busy}
        disabled={!gender}
        editing={editing}
        onBack={editing ? () => router.push("/sneh/profile") : undefined}
      />
    </form>
  )
}

function Choice({
  label,
  options,
  value,
  onChange,
  required,
}: {
  label: Copy
  options: { id: string; label: Copy }[]
  value: string | null
  onChange: (v: string) => void
  required?: boolean
}) {
  const { t, locale } = useLocale()
  return (
    <fieldset>
      <legend lang={locale} className="mb-2 text-label-m">
        {t(label)} {required && <span className="text-danger">*</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            lang={locale}
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex h-10 press items-center gap-1.5 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
              value === o.id ? "border-primary/50 bg-brand-soft text-on-soft" : "border-line-default hover:bg-subtle",
            )}
          >
            {t(o.label)} {value === o.id && <Check className="size-4 animate-pop" />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

// ── Photos ─────────────────────────────────────────────────────────────

type Slot = { key: string; mediaId: string | null; url: string | null; progress: number | null }

function PhotosStep({
  profile,
  onSaved,
  onBack,
  editing,
}: {
  profile: DatingProfileResponse
  onSaved: () => void
  onBack: () => void
  editing: boolean
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const { busy, save } = useSaver()
  const [slots, setSlots] = useState<Slot[]>(() =>
    profile.photos.map((p) => ({ key: p.id, mediaId: p.id, url: p.url, progress: null })),
  )
  const fileRef = useRef<HTMLInputElement>(null)
  const uploading = slots.some((s) => s.progress !== null)

  async function add(files: FileList) {
    const room = MAX_PHOTOS - slots.length
    for (const file of Array.from(files).slice(0, room)) {
      const key = `up-${Math.random().toString(36).slice(2)}`
      setSlots((s) => [...s, { key, mediaId: null, url: URL.createObjectURL(file), progress: 0 }])
      void uploadMedia(file, "dating", {
        onProgress: (f) => setSlots((s) => s.map((x) => (x.key === key ? { ...x, progress: f } : x))),
      })
        .then((res) =>
          setSlots((s) => s.map((x) => (x.key === key ? { ...x, mediaId: res.mediaId, progress: null } : x))),
        )
        .catch((e) => {
          setSlots((s) => s.filter((x) => x.key !== key))
          toast.error(t({ en: "Couldn’t upload a photo", km: "មិនអាចផ្ទុករូបថតបានទេ" }), {
            description: errorMessage(e, locale),
          })
        })
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const ids = slots.map((s) => s.mediaId).filter((x): x is string => !!x)
    void save(async () => {
      const res = await api.dating.setPhotos(ids)
      await mutate(snehKeys.profile, res, { revalidate: false })
    }, onSaved)
  }

  return (
    <form onSubmit={submit}>
      <p lang={locale} className="mt-2 text-body-s text-muted-foreground">
        {t({
          en: "Add up to 6 photos. The first one is what people see first — a clear face, no group shots.",
          km: "បន្ថែមរូបថតរហូតដល់ ៦។ រូបទីមួយគឺជាអ្វីដែលមនុស្សឃើញមុនគេ។",
        })}
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: MAX_PHOTOS }, (_, i) => {
          const s = slots[i]
          return (
            <li key={s?.key ?? `empty-${i}`} className="relative aspect-[3/4] overflow-hidden rounded-[18px]">
              {s ? (
                <div className="relative size-full animate-scale-in bg-subtle">
                  {s.url?.startsWith("blob:") ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local preview
                    <img src={s.url} alt="" className="absolute inset-0 size-full object-cover" />
                  ) : (
                    <RemoteImage src={s.url} alt="" fill sizes="200px" className="object-cover" />
                  )}
                  {s.progress !== null && (
                    <span className="absolute inset-0 flex items-end bg-black/30 p-2">
                      <span className="h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                        <span
                          className="block h-full origin-left rounded-full bg-white transition-transform duration-standard"
                          style={{ transform: `scaleX(${s.progress})` }}
                        />
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={i === 0}
                    aria-label={
                      i === 0 ? t({ en: "Main photo", km: "រូបចម្បង" }) : t({ en: "Make main photo", km: "ធ្វើជារូបចម្បង" })
                    }
                    onClick={() => setSlots((all) => [all[i], ...all.filter((_, j) => j !== i)])}
                    className={cn(
                      "absolute top-2 left-2 flex size-7 press items-center justify-center rounded-full text-label-s shadow-sm transition-transform",
                      i === 0 ? "bg-pink text-white" : "bg-white text-ink hover:scale-110",
                    )}
                  >
                    {i === 0 ? <Star className="size-3.5 fill-current" /> : i + 1}
                  </button>
                  <button
                    type="button"
                    aria-label={t({ en: `Remove photo ${i + 1}`, km: `ដករូបទី ${i + 1}` })}
                    onClick={() => setSlots((all) => all.filter((_, j) => j !== i))}
                    className="absolute top-2 right-2 flex size-7 press items-center justify-center rounded-full bg-black/55 text-white"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  lang={locale}
                  className="flex size-full flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-line-default bg-subtle text-label-s text-muted-foreground transition-colors outline-none hover:border-primary focus-visible:shadow-focus"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-surface text-brand-text">
                    <Plus className="size-5" />
                  </span>
                  {t({ en: "Add photo", km: "បន្ថែមរូប" })}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic"
        multiple
        className="sr-only"
        aria-label={t({ en: "Add photos", km: "បន្ថែមរូបថត" })}
        onChange={(e) => {
          if (e.target.files?.length) void add(e.target.files)
          e.target.value = ""
        }}
      />
      <p lang={locale} className="mt-3 text-caption text-faint">
        {t({ en: "Tap a number to make that photo your main one.", km: "ចុចលេខដើម្បីធ្វើរូបនោះជារូបចម្បង។" })}
      </p>
      <Footer busy={busy} disabled={uploading} editing={editing} onBack={onBack} />
    </form>
  )
}

// ── Prompts ────────────────────────────────────────────────────────────

function PromptsStep({
  profile,
  onSaved,
  onBack,
  editing,
}: {
  profile: DatingProfileResponse
  onSaved: () => void
  onBack: () => void
  editing: boolean
}) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const prompts = useApi(snehKeys.prompts, () => api.dating.prompts())
  const { busy, save } = useSaver()
  const [rows, setRows] = useState<{ promptId: number | null; answer: string }[]>(() => {
    const filled = profile.promptAnswers.map((p) => ({ promptId: p.promptId, answer: p.answer }))
    return [...filled, ...Array.from({ length: MAX_PROMPTS - filled.length }, () => ({ promptId: null, answer: "" }))]
  })
  const used = useMemo(() => new Set(rows.map((r) => r.promptId).filter(Boolean)), [rows])
  const answers = rows
    .filter((r) => r.promptId && r.answer.trim())
    .map((r) => ({ promptId: r.promptId as number, answer: r.answer.trim() }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    void save(async () => {
      const res = await api.dating.setPromptAnswers(answers)
      await mutate(snehKeys.profile, res, { revalidate: false })
    }, onSaved)
  }

  if (prompts.error && !prompts.data)
    return <InlineError className="mt-5" error={prompts.error} onRetry={() => void prompts.mutate()} />

  return (
    <form onSubmit={submit}>
      <p lang={locale} className="mt-2 text-body-s text-muted-foreground">
        {t({
          en: `Prompts give people something to talk about. Write in Khmer or English. ${answers.length}/3 done.`,
          km: `សំណួរផ្តល់ឱ្យមនុស្សនូវអ្វីដែលត្រូវនិយាយ។ សរសេរជាភាសាខ្មែរ ឬអង់គ្លេស។ ${answers.length}/3`,
        })}
      </p>
      <ul className="mt-5 flex flex-col gap-3">
        {rows.map((r, i) => (
          <li key={i} className="rounded-[18px] bg-subtle p-4">
            {prompts.isLoading ? (
              <Skeleton className="h-6 w-1/2 rounded-full" />
            ) : (
              <select
                aria-label={t({ en: `Prompt ${i + 1}`, km: `សំណួរទី ${i + 1}` })}
                lang={locale}
                value={r.promptId ?? ""}
                onChange={(e) =>
                  setRows((all) =>
                    all.map((x, j) =>
                      j === i ? { ...x, promptId: e.target.value ? Number(e.target.value) : null } : x,
                    ),
                  )
                }
                className="w-full rounded-[10px] bg-transparent text-overline text-brand-text uppercase outline-none focus-visible:shadow-focus [&:lang(km)]:tracking-normal [&:lang(km)]:normal-case"
              >
                <option value="">{t({ en: "Pick a prompt…", km: "ជ្រើសសំណួរ…" })}</option>
                {prompts.data?.map((p) => (
                  <option key={p.id} value={p.id} disabled={used.has(p.id) && r.promptId !== p.id}>
                    {locale === "km" && p.textKm ? p.textKm : p.textEn}
                  </option>
                ))}
              </select>
            )}
            <Textarea
              aria-label={t({ en: `Answer ${i + 1}`, km: `ចម្លើយទី ${i + 1}` })}
              rows={2}
              maxLength={MAX_PROMPT_ANSWER}
              disabled={!r.promptId}
              value={r.answer}
              lang={hasKhmer(r.answer) ? "km" : undefined}
              onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
              placeholder={t({ en: "Your answer…", km: "ចម្លើយរបស់អ្នក…" })}
              className="mt-1 min-h-0 border-0 bg-transparent px-0 py-1 shadow-none focus-visible:shadow-none"
            />
          </li>
        ))}
      </ul>
      <Footer busy={busy} editing={editing} onBack={onBack} />
    </form>
  )
}

// ── Preferences ────────────────────────────────────────────────────────

function PreferencesStep({ onSaved, onBack, editing }: { onSaved: () => void; onBack: () => void; editing: boolean }) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const prefs = useApi(snehKeys.preferences, () => api.dating.preferences())
  const { busy, save } = useSaver()
  const [genders, setGenders] = useState<Gender[] | null>(null)
  const [age, setAge] = useState<number[] | null>(null)
  const [distance, setDistance] = useState<number[] | null>(null)

  // Fill the form once the saved preferences arrive. A new profile starts with no one selected
  // (the server's default list would make the first tap turn a choice OFF).
  const d = prefs.data
  useEffect(() => {
    if (!d) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time init from fetched data
    setGenders((g) => g ?? (editing ? d.genders : []))
    setAge((a) => a ?? [d.minAge, d.maxAge])
    setDistance((x) => x ?? [d.maxDistanceKm])
  }, [d, editing])

  if (prefs.error && !d) return <InlineError className="mt-5" error={prefs.error} onRetry={() => void prefs.mutate()} />
  if (!genders || !age || !distance) return <Skeleton className="mt-5 h-[320px] rounded-[20px]" />

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!genders?.length || !age || !distance) return
    void save(async () => {
      const res = await api.dating.savePreferences({
        genders,
        minAge: age[0],
        maxAge: age[1],
        maxDistanceKm: distance[0],
      })
      await mutate(snehKeys.preferences, res, { revalidate: false })
      void mutate(snehKeys.discovery)
    }, onSaved)
  }

  return (
    <form onSubmit={submit} className="mt-5 flex flex-col gap-7">
      <fieldset>
        <legend lang={locale} className="mb-2 text-label-m">
          {t({ en: "Show me", km: "បង្ហាញខ្ញុំ" })}
        </legend>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => {
            const on = genders.includes(g.id)
            return (
              <button
                key={g.id}
                type="button"
                lang={locale}
                aria-pressed={on}
                onClick={() =>
                  setGenders((all) => (on ? (all ?? []).filter((x) => x !== g.id) : [...(all ?? []), g.id]))
                }
                className={cn(
                  "flex h-10 press items-center gap-1.5 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                  on
                    ? "border-primary bg-primary text-white shadow-brand"
                    : "border-line-default bg-surface text-foreground hover:bg-subtle",
                )}
              >
                {on && <Check className="size-4 animate-pop" />} {t(g.plural)}
              </button>
            )
          })}
        </div>
        <p
          lang={locale}
          aria-live="polite"
          className={cn("mt-2 text-caption", genders.length === 0 ? "text-warning" : "text-faint")}
        >
          {genders.length === 0
            ? t({ en: "Pick at least one to continue", km: "ជ្រើសយ៉ាងហោចណាស់មួយ ដើម្បីបន្ត" })
            : t({ en: "Tap again to remove a choice", km: "ចុចម្តងទៀតដើម្បីដកចេញ" })}
        </p>
      </fieldset>
      <div>
        <div lang={locale} className="flex justify-between text-label-m">
          <span>{t({ en: "Age range", km: "ចន្លោះអាយុ" })}</span>
          <span className="text-brand-text tabular-nums">
            {age[0]} – {age[1]}
          </span>
        </div>
        <Slider
          className="mt-4"
          min={18}
          max={99}
          step={1}
          minStepsBetweenThumbs={0}
          value={age}
          onValueChange={setAge}
          aria-label={t({ en: "Age range", km: "ចន្លោះអាយុ" })}
        />
      </div>
      <div>
        <div lang={locale} className="flex justify-between text-label-m">
          <span>{t({ en: "Distance", km: "ចម្ងាយ" })}</span>
          <span className="text-brand-text tabular-nums">
            {t({ en: `Up to ${distance[0]} km`, km: `រហូតដល់ ${distance[0]} គ.ម.` })}
          </span>
        </div>
        <Slider
          className="mt-4"
          min={1}
          max={200}
          step={1}
          value={distance}
          onValueChange={setDistance}
          aria-label={t({ en: "Distance", km: "ចម្ងាយ" })}
        />
        <p lang={locale} className="mt-2 text-caption text-faint">
          {t({ en: "Others only ever see a range like “2–5 km away”.", km: "អ្នកដទៃឃើញតែចន្លោះ ដូចជា «២–៥ គ.ម.»។" })}
        </p>
      </div>
      <Footer busy={busy} disabled={genders.length === 0} editing={editing} onBack={onBack} />
    </form>
  )
}
