"use client"

import Link from "next/link"
import { Lock } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useLocale } from "@/lib/i18n/locale"

/** Shown to teen accounts (GET /dating/eligibility → under_18). Figma: Sneh · Under 18. */
export function SnehUnder18() {
  const { t, locale } = useLocale()
  return (
    <div className="max-w-[460px] animate-scale-in rounded-[32px] border border-line bg-surface p-8 text-center shadow-md">
      <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-subtle text-muted-foreground">
        <Lock className="size-9" />
      </span>
      <h1 lang={locale} className="mt-5 text-h2">
        {t({ en: "Sneh is for adults only", km: "ស្នេហ៍សម្រាប់តែមនុស្សពេញវ័យ" })}
      </h1>
      <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
        {t({
          en: "Your account says you’re under 18, so Sneh stays switched off. Everything else on Zolie — your feed, Clips, stories and events — works as usual.",
          km: "គណនីរបស់អ្នកបង្ហាញថាអ្នកអាយុក្រោម ១៨ ឆ្នាំ ដូច្នេះស្នេហ៍នៅតែបិទ។ អ្វីៗផ្សេងទៀតនៅលើ Zolie ដំណើរការធម្មតា។",
        })}
      </p>
      <p lang={locale} className="mt-3 text-body-s text-faint">
        {t({
          en: "Think your birthday is wrong? Contact support and we’ll check it with you.",
          km: "គិតថាថ្ងៃកំណើតខុស? ទាក់ទងផ្នែកជំនួយ ហើយយើងនឹងពិនិត្យជាមួយអ្នក។",
        })}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild lang={locale}>
          <Link href="/home">{t({ en: "Back to home", km: "ត្រឡប់ទៅទំព័រដើម" })}</Link>
        </Button>
        <Button variant="outline" asChild lang={locale}>
          <Link href="/settings/help">{t({ en: "Contact support", km: "ទាក់ទងជំនួយ" })}</Link>
        </Button>
      </div>
    </div>
  )
}
