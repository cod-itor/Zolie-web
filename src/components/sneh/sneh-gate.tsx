"use client"

/**
 * Every Sneh screen sits behind GET /dating/eligibility:
 *   under_18   → /sneh/under-18
 *   no_profile → /sneh/welcome (ground rules → setup)
 *   paused/off → a calm status screen with "Turn Sneh on" (PATCH /dating/profile/status {on})
 * `allow` lets a screen render for some of those reasons (setup: no_profile; profile: paused/off).
 */
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { Heart, Loader2, Pause, Power } from "lucide-react"
import { toast } from "sonner"

import { InlineError } from "@/components/shared/data-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { errorMessage } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import type { EligibilityResponse } from "@/types/api"

import { fetchEligibility, gateTarget, snehKeys } from "./sneh-data"

type Reason = NonNullable<EligibilityResponse["reason"]>

export function useEligibility() {
  return useApi(snehKeys.eligibility, fetchEligibility)
}

export function SnehGate({
  children,
  allow = [],
  fallback,
}: {
  children: React.ReactNode
  allow?: readonly Reason[]
  fallback?: React.ReactNode
}) {
  const router = useRouter()
  const { data, error, mutate } = useEligibility()
  const target = data ? gateTarget(data, allow) : null

  useEffect(() => {
    if (target === "under-18") router.replace("/sneh/under-18")
    else if (target === "welcome") router.replace("/sneh/welcome")
  }, [target, router])

  if (!data) {
    if (error) return <InlineError className="mt-5" error={error} onRetry={() => void mutate()} />
    return <>{fallback ?? <Skeleton className="mt-5 h-[520px] rounded-[28px]" />}</>
  }
  if (target === "inactive") return <InactiveScreen reason={data.reason as "paused" | "off"} />
  if (target) return <>{fallback ?? <Skeleton className="mt-5 h-[520px] rounded-[28px]" />}</>
  return <>{children}</>
}

/** Paused or off: explain what that means and offer to switch it back on. */
export function InactiveScreen({ reason }: { reason: "paused" | "off" }) {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const [busy, setBusy] = useState(false)
  async function turnOn() {
    setBusy(true)
    try {
      await api.dating.setStatus("on")
      await mutate(snehKeys.eligibility)
      void mutate(snehKeys.profile)
      toast.success(t({ en: "Sneh is on again 💜", km: "ស្នេហ៍បានបើកវិញ 💜" }))
    } catch (e) {
      toast.error(errorMessage(e, locale))
      setBusy(false)
    }
  }
  const paused = reason === "paused"
  return (
    <div className="mt-5 flex animate-scale-in flex-col items-center rounded-[28px] border border-line bg-surface px-6 py-14 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-pink-soft text-pink">
        {paused ? <Pause className="size-9" /> : <Power className="size-9" />}
      </span>
      <h2 lang={locale} className="mt-5 text-h3">
        {paused ? t({ en: "Sneh is paused", km: "ស្នេហ៍កំពុងផ្អាក" }) : t({ en: "Sneh is off", km: "ស្នេហ៍បានបិទ" })}
      </h2>
      <p lang={locale} className="mt-2 max-w-sm text-body-m text-muted-foreground">
        {paused
          ? t({
              en: "You’re hidden from new picks. Your matches and chats are still here.",
              km: "អ្នកត្រូវបានលាក់ពីការជ្រើសរើសថ្មី។ ការផ្គូផ្គង និងការជជែកនៅតែមាន។",
            })
          : t({
              en: "Your dating profile, likes and matches are hidden. Turn it on to see picks again.",
              km: "ប្រវត្តិរូបណាត់ជួប ការចូលចិត្ត និងការផ្គូផ្គងត្រូវបានលាក់។",
            })}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button onClick={() => void turnOn()} disabled={busy} className="press" lang={locale}>
          {busy ? <Loader2 className="animate-spin" /> : <Heart />} {t({ en: "Turn Sneh on", km: "បើកស្នេហ៍" })}
        </Button>
        <Button variant="outline" asChild lang={locale}>
          <Link href="/sneh/profile">{t({ en: "Sneh settings", km: "ការកំណត់ស្នេហ៍" })}</Link>
        </Button>
      </div>
    </div>
  )
}
