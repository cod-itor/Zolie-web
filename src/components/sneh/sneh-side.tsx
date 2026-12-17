"use client"

import Link from "next/link"
import { ShieldCheck } from "lucide-react"

import { RemoteImage } from "@/components/shared/remote-image"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"

import { snehKeys } from "./sneh-data"
import { useEligibility } from "./sneh-gate"
import { useMatches } from "./sneh-matches"

/** Sneh right rail: newest matches (same cache as /sneh/matches), likes this week, safety tips. */
export function SnehSide() {
  const { t, locale } = useLocale()
  const eligible = !!useEligibility().data?.eligible
  return (
    <>
      {eligible && <RailMatches />}
      {eligible && <RailLikes />}
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 lang={locale} className="flex items-center gap-2 text-title-m">
          <ShieldCheck className="size-5 text-brand-text" /> {t({ en: "Date safely", km: "ណាត់ជួបដោយសុវត្ថិភាព" })}
        </h2>
        <p lang={locale} className="mt-2 text-body-s text-muted-foreground">
          {t({
            en: "Distance shows as a range, never your exact location. Meet in public and tell a friend.",
            km: "ចម្ងាយបង្ហាញជាចន្លោះ មិនមែនទីតាំងពិតប្រាកដទេ។ ជួបគ្នានៅទីសាធារណៈ ហើយប្រាប់មិត្តភក្តិ។",
          })}
        </p>
        <Link
          href="/settings/help"
          lang={locale}
          className="mt-2 inline-block text-label-m text-brand-text hover:underline"
        >
          {t({ en: "Safety tips", km: "គន្លឹះសុវត្ថិភាព" })}
        </Link>
      </section>
    </>
  )
}

function RailMatches() {
  const { t, locale } = useLocale()
  const list = useMatches()
  const items = list.items.slice(0, 4)
  if (items.length === 0) return null
  return (
    <section className="flex animate-fade-in flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <h2 lang={locale} className="text-title-l">
          {t({ en: "New matches", km: "ការផ្គូផ្គងថ្មី" })}
        </h2>
        <Link href="/sneh/matches" lang={locale} className="text-label-m text-brand-text hover:underline">
          {t({ en: "See all", km: "មើលទាំងអស់" })}
        </Link>
      </div>
      <ul className="flex gap-3">
        {items.map((m) => (
          <li key={m.id}>
            <Link
              href={m.conversationId ? `/messages/${m.conversationId}` : "/sneh/matches"}
              prefetch={false}
              className="flex w-[68px] flex-col items-center gap-1.5 text-caption"
            >
              <span className="relative size-16 overflow-hidden rounded-full bg-subtle ring-2 ring-pink ring-offset-2 ring-offset-background">
                <RemoteImage src={m.profile.photos[0]?.url} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="w-full truncate text-center">{m.profile.displayName}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function RailLikes() {
  const { t, locale } = useLocale()
  const count = useApi(snehKeys.likesCount, () => api.dating.receivedLikesCount())
  const n = count.data?.count ?? 0
  if (!n) return null
  return (
    <Link
      href="/sneh/likes"
      className="flex animate-fade-in items-center gap-3 rounded-[24px] bg-[linear-gradient(135deg,#f43f6e,#7b2ff2)] p-5 text-white shadow-brand outline-none focus-visible:shadow-focus"
    >
      <span className="text-[34px] leading-none font-extrabold tabular-nums">{n}</span>
      <span lang={locale} className="text-body-m">
        {t({
          en: `${n === 1 ? "person" : "people"} liked you this week. Like back to match.`,
          km: "នាក់បានចូលចិត្តអ្នកសប្តាហ៍នេះ។",
        })}
      </span>
    </Link>
  )
}
