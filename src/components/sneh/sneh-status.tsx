"use client"

/**
 * My dating profile: preview of how others see me (GET /dating/profile), quick links to edit each
 * part, and status on / paused / off (PATCH /dating/profile/status, optimistic).
 */
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Camera, CircleX, Heart, MapPin, MessageSquareQuote, Pause, Pencil, SlidersHorizontal } from "lucide-react"

import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { optimistic } from "@/lib/api/optimistic"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DatingCardResponse, DatingProfileResponse } from "@/types/api"

import { SnehCard } from "./sneh-card"
import { snehKeys } from "./sneh-data"
import { LocationPrompt } from "./sneh-dialogs"

type Status = DatingProfileResponse["status"]

const OPTIONS: {
  id: Status
  api: "on" | "paused" | "off"
  title: Copy
  desc: Copy
  icon: typeof Heart
  tone: string
}[] = [
  {
    id: "active",
    api: "on",
    title: { en: "On", km: "បើក" },
    desc: { en: "You show up in picks and can match.", km: "អ្នកបង្ហាញក្នុងការជ្រើសរើស ហើយអាចផ្គូផ្គងបាន។" },
    icon: Heart,
    tone: "text-pink",
  },
  {
    id: "paused",
    api: "paused",
    title: { en: "Paused", km: "ផ្អាក" },
    desc: {
      en: "You’re hidden from new picks. Matches and chats stay.",
      km: "លាក់ពីការជ្រើសរើសថ្មី។ ការផ្គូផ្គង និងការជជែកនៅដដែល។",
    },
    icon: Pause,
    tone: "text-sun",
  },
  {
    id: "off",
    api: "off",
    title: { en: "Off", km: "បិទ" },
    desc: {
      en: "Your dating profile, likes and matches are hidden. You can turn it back on later.",
      km: "ប្រវត្តិរូប ការចូលចិត្ត និងការផ្គូផ្គងត្រូវបានលាក់។ អ្នកអាចបើកវិញពេលក្រោយ។",
    },
    icon: CircleX,
    tone: "text-danger",
  },
]

export const fetchDatingProfile = () => api.dating.profile()

export function SnehStatus() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const profile = useApi(snehKeys.profile, fetchDatingProfile)
  const p = profile.data

  if (!p) {
    if (profile.error)
      return <InlineError className="mt-5" error={profile.error} onRetry={() => void profile.mutate()} />
    return <Skeleton className="mt-5 h-[640px] rounded-[28px]" />
  }

  async function setStatus(next: (typeof OPTIONS)[number]) {
    if (!p || p.status === next.id) return
    const before = p
    await optimistic({
      apply: () => void profile.mutate({ ...before, status: next.id }, { revalidate: false }),
      rollback: () => void profile.mutate(before, { revalidate: false }),
      request: () => api.dating.setStatus(next.api),
      onSuccess: (res) => {
        void profile.mutate(res, { revalidate: false })
        void mutate(snehKeys.eligibility)
        void mutate(snehKeys.discovery)
      },
      failMessage: t({ en: "Couldn’t change your status", km: "មិនអាចប្តូរស្ថានភាពបានទេ" }),
      locale,
    })
  }

  // How others see me: my profile in card form
  const preview: DatingCardResponse = {
    userId: p.userId,
    displayName: p.displayName,
    age: p.showAge ? p.age : null,
    bio: p.bio,
    gender: p.gender,
    lookingFor: p.lookingFor,
    education: p.showEducation ? p.education : null,
    occupation: p.showOccupation ? p.occupation : null,
    city: p.showCity ? p.city : null,
    distanceBand: null,
    interests: p.interests,
    sharedInterests: [],
    photos: p.photos,
    promptAnswers: p.promptAnswers,
  }

  const edits = [
    { step: "about", icon: Pencil, label: { en: "About me & interests", km: "អំពីខ្ញុំ និងចំណាប់អារម្មណ៍" }, done: true },
    {
      step: "photos",
      icon: Camera,
      label: { en: `Photos · ${p.photos.length}/6`, km: `រូបថត · ${p.photos.length}/6` },
      done: p.photos.length > 0,
    },
    {
      step: "prompts",
      icon: MessageSquareQuote,
      label: { en: `Prompts · ${p.promptAnswers.length}/3`, km: `សំណួរ · ${p.promptAnswers.length}/3` },
      done: p.promptAnswers.length > 0,
    },
    {
      step: "preferences",
      icon: SlidersHorizontal,
      label: { en: "Who I’d like to meet", km: "អ្នកដែលខ្ញុំចង់ជួប" },
      done: true,
    },
  ] as const

  return (
    <>
      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start">
        <section aria-labelledby="preview-h" className="flex flex-col items-center gap-3">
          <h2 id="preview-h" lang={locale} className="self-start text-title-l">
            {t({ en: "How others see you", km: "របៀបដែលអ្នកដទៃឃើញអ្នក" })}
          </h2>
          <SnehCard card={preview} static onExpired={() => void profile.mutate()} />
        </section>
        <div className="flex flex-col gap-5">
          <section className="rounded-[24px] border border-line bg-surface p-2">
            <h2 lang={locale} className="px-3 pt-3 pb-2 text-title-l">
              {t({ en: "Edit profile", km: "កែប្រវត្តិរូប" })}
            </h2>
            <ul>
              {edits.map((e) => (
                <li key={e.step}>
                  <Link
                    href={`/sneh/setup?step=${e.step}`}
                    className="flex items-center gap-3 rounded-[16px] px-3 py-3 outline-none hover:bg-subtle focus-visible:shadow-focus"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand-text">
                      <e.icon className="size-5" />
                    </span>
                    <span lang={locale} className="flex-1 text-title-s">
                      {t(e.label)}
                    </span>
                    {!e.done && (
                      <span
                        lang={locale}
                        className="rounded-full bg-warning-soft px-2 py-0.5 text-label-s text-warning"
                      >
                        {t({ en: "Add", km: "បន្ថែម" })}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {!p.hasLocation && (
            <section className="rounded-[24px] border border-line bg-surface p-5">
              <LocationPrompt compact onDone={() => void profile.mutate()} />
            </section>
          )}
          {p.hasLocation && <LocationRefresh onDone={() => void profile.mutate()} />}
        </div>
      </div>

      <section className="mt-5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
        <h2 lang={locale} className="text-h3">
          {t({ en: "Sneh status", km: "ស្ថានភាពស្នេហ៍" })}
        </h2>
        <p lang={locale} className="text-body-s text-muted-foreground">
          {t({ en: "Choose how visible you are on Sneh", km: "ជ្រើសរើសកម្រិតដែលអ្នកអាចមើលឃើញនៅស្នេហ៍" })}
        </p>
        <div
          role="radiogroup"
          aria-label={t({ en: "Sneh status", km: "ស្ថានភាពស្នេហ៍" })}
          className="mt-4 flex flex-col gap-2.5"
        >
          {OPTIONS.map((o) => (
            <label
              key={o.id}
              lang={locale}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-[18px] border p-4 transition-colors duration-standard has-focus-visible:shadow-focus",
                p.status === o.id ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
              )}
            >
              <span className={cn("flex size-10 items-center justify-center rounded-full bg-subtle", o.tone)}>
                <o.icon className={cn("size-5", p.status === o.id && "animate-pop")} key={String(p.status === o.id)} />
              </span>
              <span className="flex-1">
                <span className="block text-title-s">{t(o.title)}</span>
                <span className="block text-body-s text-muted-foreground">{t(o.desc)}</span>
              </span>
              <input
                type="radio"
                name="sneh-status"
                value={o.id}
                checked={p.status === o.id}
                onChange={() => void setStatus(o)}
                className="size-5 accent-[var(--zo-brand-primary)]"
              />
            </label>
          ))}
        </div>
      </section>
    </>
  )
}

function LocationRefresh({ onDone }: { onDone: () => void }) {
  const { t, locale } = useLocale()
  return (
    <section className="flex items-center gap-3 rounded-[24px] border border-line bg-surface p-4">
      <span className="flex size-10 items-center justify-center rounded-full bg-success-soft text-success">
        <MapPin className="size-5" />
      </span>
      <span lang={locale} className="flex-1 text-body-s text-muted-foreground">
        {t({
          en: "Your area is set. Moved? Update it so distances stay right.",
          km: "តំបន់របស់អ្នកបានកំណត់។ ផ្លាស់ទីលំនៅ? ធ្វើបច្ចុប្បន្នភាព។",
        })}
      </span>
      <Button variant="outline" size="sm" asChild lang={locale}>
        <Link href="/sneh/setup?step=location" onClick={onDone}>
          {t({ en: "Update", km: "ធ្វើបច្ចុប្បន្នភាព" })}
        </Link>
      </Button>
    </section>
  )
}
