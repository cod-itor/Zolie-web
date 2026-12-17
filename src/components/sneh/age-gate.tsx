"use client"

/** Sneh welcome / ground rules (Figma: Sneh · Age gate). Shown when GET /dating/eligibility says no_profile. */
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, EyeOff, Flag, Heart, ShieldCheck } from "lucide-react"

import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { useMaybeMe } from "@/lib/auth/session"
import { longDate } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"

import { useEligibility } from "./sneh-gate"

export function AgeGate() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const me = useMaybeMe()
  const { data, error, mutate } = useEligibility()
  const [agree, setAgree] = useState(false)

  useEffect(() => {
    if (data?.reason === "under_18") router.replace("/sneh/under-18")
    else if (data && data.reason !== "no_profile") router.replace("/sneh")
  }, [data, router])

  if (error && !data) return <InlineError error={error} onRetry={() => void mutate()} />
  if (!data || data.reason !== "no_profile")
    return <Skeleton className="h-[560px] w-full max-w-[480px] rounded-[32px]" />

  const dob = me?.dateOfBirth ? longDate(`${me.dateOfBirth}T05:00:00Z`, locale) : null
  const rules = [
    [
      ShieldCheck,
      { en: "Only adults. We remove anyone under 18.", km: "សម្រាប់មនុស្សពេញវ័យប៉ុណ្ណោះ។ យើងដកអ្នកអាយុក្រោម ១៨ ចេញ។" },
    ],
    [
      EyeOff,
      { en: "You can hide your Sneh profile from people you follow.", km: "អ្នកអាចលាក់ប្រវត្តិរូបស្នេហ៍ពីអ្នកដែលអ្នកតាមដាន។" },
    ],
    [Heart, { en: "Be kind. Five picks a day, no spam.", km: "សូមមានចិត្តល្អ។ ប្រាំនាក់ក្នុងមួយថ្ងៃ គ្មានសារឥតបានការ។" }],
    [
      Flag,
      {
        en: "Report anything that feels off — we review every report.",
        km: "រាយការណ៍អ្វីដែលមិនប្រក្រតី — យើងពិនិត្យរាល់របាយការណ៍។",
      },
    ],
  ] as const

  return (
    <div className="mx-auto w-full max-w-[480px] animate-scale-in rounded-[32px] border border-line bg-surface p-6 text-center shadow-md md:p-10">
      <span className="mx-auto flex size-[88px] animate-pop items-center justify-center rounded-full bg-pink-soft text-pink">
        <Heart className="size-10" />
      </span>
      <h1 lang={locale} className="mt-5 text-h2">
        {t({ en: "Sneh is an 18+ space", km: "ស្នេហ៍សម្រាប់អាយុ ១៨+" })}
      </h1>
      <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
        {dob
          ? t({
              en: `Your date of birth (${dob}) says you can join. Before you start, a few ground rules:`,
              km: `ថ្ងៃខែឆ្នាំកំណើតរបស់អ្នក (${dob}) អនុញ្ញាតឱ្យចូលរួម។ មុនចាប់ផ្តើម សូមអានច្បាប់ទាំងនេះ៖`,
            })
          : t({ en: "Before you start, a few ground rules:", km: "មុនចាប់ផ្តើម សូមអានច្បាប់ទាំងនេះ៖" })}
      </p>
      <ul lang={locale} className="mt-5 flex flex-col gap-3 rounded-[20px] bg-subtle p-5 text-left text-body-s">
        {rules.map(([Icon, copy], i) => (
          <li key={i} className="flex animate-enter gap-3 stagger" style={{ "--i": i } as React.CSSProperties}>
            <Icon className="size-[18px] shrink-0 text-brand-text" /> {t(copy)}
          </li>
        ))}
      </ul>
      <label lang={locale} className="mt-5 flex items-center gap-2.5 text-left text-body-m">
        <Checkbox checked={agree} onCheckedChange={(c) => setAgree(c === true)} />
        {t({
          en: "I’m 18 or older and I agree to the Sneh guidelines",
          km: "ខ្ញុំមានអាយុ ១៨ ឆ្នាំឡើង ហើយយល់ព្រមនឹងគោលការណ៍ស្នេហ៍",
        })}
      </label>
      <Button
        size="lg"
        className="mt-5 w-full press"
        disabled={!agree}
        onClick={() => router.push("/sneh/setup")}
        lang={locale}
      >
        {t({ en: "Set up my dating profile", km: "រៀបចំប្រវត្តិរូបណាត់ជួប" })} <ArrowRight />
      </Button>
      <Link
        href="/home"
        lang={locale}
        className="mt-3 inline-block text-label-m text-muted-foreground hover:text-foreground hover:underline"
      >
        {t({ en: "Not now", km: "មិនមែនឥឡូវ" })}
      </Link>
    </div>
  )
}
