"use client"

/**
 * Edit profile (Figma: Edit profile · Desktop / Mobile).
 *   PATCH /me {displayName, khmerName, bio, websiteUrl, city, username, favoritePlaceIds, avatarMediaId, coverMediaId}
 *   - photo + cover upload start as soon as a file is picked: uploadMedia(file, "avatar") (3 steps, progress),
 *     shown right away from the local preview; Save waits for any upload still running
 *   - username availability: GET /usernames/{u}/availability (debounced); USERNAME_TAKEN from PATCH as a field error
 *   - favourite places: GET /places?q= (max 6)
 *   - success → useSession().setMe(result), profile cache updated, back to the profile
 */
import { startTransition, useDeferredValue, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { AtSign, Camera, Check, Link as LinkIcon, Loader2, MapPin, Plus, Search, X } from "lucide-react"

import { TextField } from "@/components/auth/fields"
import { DefaultCover } from "@/components/profile/default-cover"
import { accountKeys, placeName } from "@/components/profile/profile-utils"
import { RemoteImage } from "@/components/shared/remote-image"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { api, errorMessage, hasCode } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { uploadMedia, type UploadedMedia } from "@/lib/api/upload"
import { useMe, useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { PlaceResponse, ProfileResponse } from "@/types/api"

import { SettingsPage } from "./settings-ui"
import {
  draftFromMe,
  PROFILE_LIMITS,
  profilePatch,
  USERNAME_RE,
  validateProfile,
  type Copy,
  type ProfileDraft,
  type ProfileErrors,
} from "./settings-utils"

type Upload = {
  preview: string
  progress: number
  promise: Promise<UploadedMedia | null>
  mediaId?: string
  failed?: boolean
}

export function EditProfileForm() {
  const { t, locale } = useLocale()
  const me = useMe()
  const { setMe } = useSession()
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromMe(me))
  const [places, setPlaces] = useState<PlaceResponse[]>(me.favoritePlaces)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [saving, setSaving] = useState(false)
  const [avatar, setAvatar] = useState<Upload | null>(null)
  const [cover, setCover] = useState<Upload | null>(null)
  const avatarInput = useRef<HTMLInputElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)

  const set = <K extends keyof ProfileDraft>(k: K, v: ProfileDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  // Username availability (debounced, only when it changed and looks valid)
  const uname = useDeferredValue(draft.username.trim().toLowerCase())
  const [debounced, setDebounced] = useState(uname)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(uname), 400)
    return () => clearTimeout(id)
  }, [uname])
  const checkName = debounced !== me.username && USERNAME_RE.test(debounced)
  const availability = useApi(checkName ? ["username-availability", debounced] : null, () =>
    api.auth.usernameAvailability(debounced),
  )
  const nameTaken = checkName && availability.data?.available === false

  function startUpload(file: File, which: "avatar" | "cover") {
    const setter = which === "avatar" ? setAvatar : setCover
    const preview = URL.createObjectURL(file)
    const promise = uploadMedia(file, "avatar", {
      onProgress: (f) => setter((u) => (u && u.preview === preview ? { ...u, progress: f } : u)),
    })
      .then((res) => {
        setter((u) => (u && u.preview === preview ? { ...u, progress: 1, mediaId: res.mediaId } : u))
        return res
      })
      .catch((e) => {
        setter((u) => (u && u.preview === preview ? { ...u, failed: true } : u))
        toast.error(t({ en: "Upload failed", km: "ការផ្ទុកឡើងបរាជ័យ" }), { description: errorMessage(e, locale) })
        return null
      })
    setter({ preview, progress: 0, promise })
  }

  const patch = profilePatch(me, { ...draft, favoritePlaceIds: places.map((p) => p.id) })
  const dirty = Object.keys(patch).length > 0 || !!avatar || !!cover

  async function save() {
    const full = { ...draft, favoritePlaceIds: places.map((p) => p.id) }
    const errs = validateProfile(full)
    if (nameTaken) errs.username = { en: "That username is taken", km: "ឈ្មោះអ្នកប្រើនេះមានគេប្រើហើយ" }
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return
    setSaving(true)
    const [a, c] = await Promise.all([avatar?.promise, cover?.promise])
    if ((avatar && !a) || (cover && !c)) {
      setSaving(false)
      return
    }
    try {
      const body = {
        ...profilePatch(me, full),
        ...(a ? { avatarMediaId: a.mediaId } : {}),
        ...(c ? { coverMediaId: c.mediaId } : {}),
      }
      const res = await api.me.update(body)
      // Keep the profile page in sync without a refetch flash
      void mutate<ProfileResponse>(
        keys.profile(res.username),
        (p) =>
          p
            ? {
                ...p,
                username: res.username,
                displayName: res.displayName,
                khmerName: res.khmerName,
                bio: res.bio,
                websiteUrl: res.websiteUrl,
                city: res.city,
                avatarUrl: res.avatarUrl,
                coverUrl: res.coverUrl,
                favoritePlaces: res.favoritePlaces,
              }
            : p,
        { revalidate: true },
      )
      // One transition for the session update + navigation (the profile page's avatar ViewTransition
      // morphs here). No toast: sonner flushSyncs, which would cancel a preparing view transition;
      // landing on the updated profile is the confirmation.
      startTransition(() => {
        setMe(res)
        router.push(`/u/${res.username}`)
      })
    } catch (e) {
      if (hasCode(e, "USERNAME_TAKEN"))
        setErrors({ username: { en: "That username is taken", km: "ឈ្មោះអ្នកប្រើនេះមានគេប្រើហើយ" } })
      else
        toast.error(t({ en: "Couldn’t save your profile", km: "មិនអាចរក្សាទុកប្រវត្តិរូបបានទេ" }), {
          description: errorMessage(e, locale),
        })
      setSaving(false)
    }
  }

  const err = (k: keyof ProfileDraft) => (errors[k] ? t(errors[k] as Copy) : undefined)
  const uploading = (avatar && !avatar.mediaId && !avatar.failed) || (cover && !cover.mediaId && !cover.failed)

  return (
    <SettingsPage title={{ en: "Edit profile", km: "កែប្រវត្តិរូប" }} backHref="/settings/account">
      <form
        noValidate
        lang={locale}
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        className="overflow-hidden rounded-[28px] border border-line bg-surface"
      >
        {/* Cover */}
        <div className="relative aspect-[3/1] bg-brand-soft">
          {!cover && !me.coverUrl && <DefaultCover />}
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
            <img src={cover.preview} alt="" className="absolute inset-0 size-full animate-fade-in object-cover" />
          ) : (
            me.coverUrl && <RemoteImage src={me.coverUrl} alt="" fill sizes="720px" className="object-cover" />
          )}
          {cover && !cover.mediaId && !cover.failed && <ProgressBar value={cover.progress} />}
          <Button
            type="button"
            variant="glass"
            size="sm"
            className="absolute right-3 bottom-3 press bg-black/45"
            onClick={() => coverInput.current?.click()}
          >
            <Camera /> {t({ en: "Change cover", km: "ប្តូរក្របខាងលើ" })}
          </Button>
          <input
            ref={coverInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label={t({ en: "Choose a cover photo", km: "ជ្រើសរូបក្របខាងលើ" })}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) startUpload(f, "cover")
              e.target.value = ""
            }}
          />
        </div>

        <div className="flex flex-col gap-5 p-5 md:p-6">
          {/* Photo + live preview of the name line */}
          <div className="-mt-16 flex items-end gap-4">
            <span className="relative">
              {avatar ? (
                <span className="relative block size-24 animate-scale-in overflow-hidden rounded-full border-4 border-surface bg-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                  <img
                    src={avatar.preview}
                    alt={t({ en: "Your new photo", km: "រូបថ្មីរបស់អ្នក" })}
                    className="size-full object-cover"
                  />
                  {!avatar.mediaId && !avatar.failed && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-label-s text-white">
                      {Math.round(avatar.progress * 100)}%
                    </span>
                  )}
                </span>
              ) : (
                <UserAvatar
                  src={me.avatarUrl}
                  name={me.displayName}
                  alt={t({ en: "Your photo", km: "រូបរបស់អ្នក" })}
                  size={96}
                  className="border-4 border-surface"
                />
              )}
              <button
                type="button"
                aria-label={t({ en: "Change photo", km: "ប្តូររូប" })}
                onClick={() => avatarInput.current?.click()}
                className="absolute right-0 bottom-0 flex size-8 press items-center justify-center rounded-full border-2 border-surface bg-primary text-white outline-none focus-visible:shadow-focus"
              >
                <Camera className="size-4" />
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label={t({ en: "Choose a profile photo", km: "ជ្រើសរូបប្រវត្តិរូប" })}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) startUpload(f, "avatar")
                  e.target.value = ""
                }}
              />
            </span>
            <span className="min-w-0 pb-1">
              <span className="block truncate text-title-l">{draft.displayName || me.displayName}</span>
              {draft.khmerName && (
                <span lang="km" className="block truncate font-khmer text-km-body text-muted-foreground">
                  {draft.khmerName}
                </span>
              )}
              <span className="block truncate text-caption text-faint">
                @{draft.username.trim().toLowerCase() || me.username}
              </span>
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={t({ en: "Display name", km: "ឈ្មោះបង្ហាញ" })}
              value={draft.displayName}
              maxLength={PROFILE_LIMITS.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              error={err("displayName")}
            />
            <TextField
              label={t({ en: "Khmer name (optional)", km: "ឈ្មោះខ្មែរ (ស្រេចចិត្ត)" })}
              lang="km"
              className="[&_input]:font-khmer"
              value={draft.khmerName}
              maxLength={PROFILE_LIMITS.khmerName}
              onChange={(e) => set("khmerName", e.target.value)}
              error={err("khmerName")}
            />
          </div>
          <TextField
            label={t({ en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}
            icon={AtSign}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={draft.username}
            onChange={(e) => set("username", e.target.value.toLowerCase())}
            error={
              err("username") ??
              (nameTaken ? t({ en: "That username is taken", km: "ឈ្មោះអ្នកប្រើនេះមានគេប្រើហើយ" }) : undefined)
            }
            success={checkName && availability.data?.available ? t({ en: "Available", km: "អាចប្រើបាន" }) : undefined}
            hint={`zolie.app/u/${draft.username.trim().toLowerCase() || me.username}`}
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="bio" className="text-label-m">
              {t({ en: "Bio", km: "ជីវប្រវត្តិ" })}
            </label>
            <Textarea
              id="bio"
              rows={3}
              value={draft.bio}
              aria-invalid={!!errors.bio}
              onChange={(e) => set("bio", e.target.value)}
              className="bg-subtle"
            />
            <p
              className={cn(
                "text-right text-caption",
                draft.bio.length > PROFILE_LIMITS.bio ? "text-danger" : "text-faint",
              )}
            >
              {draft.bio.length} / {PROFILE_LIMITS.bio}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={t({ en: "Website", km: "គេហទំព័រ" })}
              icon={LinkIcon}
              inputMode="url"
              autoCapitalize="none"
              value={draft.websiteUrl}
              maxLength={PROFILE_LIMITS.websiteUrl}
              onChange={(e) => set("websiteUrl", e.target.value)}
              error={err("websiteUrl")}
            />
            <TextField
              label={t({ en: "City", km: "ទីក្រុង" })}
              icon={MapPin}
              value={draft.city}
              maxLength={PROFILE_LIMITS.city}
              onChange={(e) => set("city", e.target.value)}
              error={err("city")}
            />
          </div>
          <fieldset>
            <legend className="mb-2 text-label-m">{t({ en: "Favourite places", km: "កន្លែងដែលចូលចិត្ត" })}</legend>
            <ul className="flex flex-wrap gap-2">
              {places.map((p) => (
                <li
                  key={p.id}
                  className="flex h-9 animate-scale-in items-center gap-1.5 rounded-full bg-subtle pr-1.5 pl-3 text-label-m"
                >
                  <MapPin className="size-3.5" aria-hidden="true" /> {placeName(p, locale)}
                  <button
                    type="button"
                    aria-label={t({ en: `Remove ${p.nameEn}`, km: `ដក ${placeName(p, "km")}` })}
                    onClick={() => setPlaces((a) => a.filter((x) => x.id !== p.id))}
                    className="flex size-6 press items-center justify-center rounded-full outline-none hover:bg-pressed focus-visible:shadow-focus"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
              {places.length < PROFILE_LIMITS.places && (
                <li>
                  <PlacePicker
                    chosen={places}
                    onPick={(p) => setPlaces((a) => (a.some((x) => x.id === p.id) ? a : [...a, p]))}
                  />
                </li>
              )}
            </ul>
          </fieldset>
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button type="button" variant="outline" className="press" onClick={() => router.back()}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button type="submit" className="press" disabled={saving || !dirty}>
              {saving && <Loader2 className="animate-spin" />}
              {saving && uploading
                ? t({ en: "Uploading…", km: "កំពុងផ្ទុកឡើង…" })
                : t({ en: "Save changes", km: "រក្សាទុក" })}
            </Button>
          </div>
        </div>
      </form>
    </SettingsPage>
  )
}

function ProgressBar({ value }: { value: number }) {
  return (
    <span className="absolute inset-x-0 bottom-0 h-1 bg-black/20" aria-hidden="true">
      <span
        className="block h-full origin-left bg-white transition-transform duration-standard ease-enter"
        style={{ transform: `scaleX(${Math.max(0.04, value)})` }}
      />
    </span>
  )
}

function PlacePicker({ chosen, onPick }: { chosen: PlaceResponse[]; onPick: (p: PlaceResponse) => void }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const query = useDeferredValue(q.trim())
  const { data, isLoading } = useApi(open ? accountKeys.places(query) : null, () =>
    query ? api.places.search(query) : api.places.popular(),
  )
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-9 press">
          <Plus /> {t({ en: "Add place", km: "បន្ថែមកន្លែង" })}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] p-2" lang={locale}>
        <label className="flex h-10 items-center gap-2 rounded-full bg-subtle px-3">
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{t({ en: "Search places", km: "ស្វែងរកកន្លែង" })}</span>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t({ en: "Search places", km: "ស្វែងរកកន្លែង" })}
            className="min-w-0 flex-1 bg-transparent text-body-m outline-none"
          />
        </label>
        <ul className="mt-2 max-h-[260px] overflow-y-auto" role="listbox" aria-label={t({ en: "Places", km: "កន្លែង" })}>
          {isLoading && !data ? (
            <li className="flex justify-center py-4">
              <Loader2 className="size-5 animate-spin text-faint" />
            </li>
          ) : data?.length === 0 ? (
            <li className="py-4 text-center text-body-s text-muted-foreground">
              {t({ en: "No places found", km: "រកមិនឃើញកន្លែង" })}
            </li>
          ) : (
            data?.map((p) => {
              const on = chosen.some((x) => x.id === p.id)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    disabled={on}
                    onClick={() => {
                      onPick(p)
                      setOpen(false)
                      setQ("")
                    }}
                    className="flex w-full items-center gap-2 rounded-[12px] px-3 py-2 text-left text-body-m outline-none hover:bg-subtle focus-visible:bg-subtle disabled:opacity-60"
                  >
                    <MapPin className="size-4 text-brand-text" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{placeName(p, locale)}</span>
                    {on && <Check className="size-4 text-brand-text" aria-hidden="true" />}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
