"use client"

import { MobileHeader } from "@/components/layout/mobile-header"
import { useMaybeMe } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

export function InsightsHeader() {
  const { t, locale } = useLocale()
  const me = useMaybeMe()
  return (
    <>
      <MobileHeader title={t({ en: "Insights", km: "ស្ថិតិ" })} backHref={me ? `/u/${me.username}` : "/home"} />
      <header className="mx-auto hidden max-w-[1000px] px-8 pt-7 md:block" lang={locale}>
        <h1 className="text-h1 text-foreground">{t({ en: "Insights", km: "ស្ថិតិ" })}</h1>
        <p className="text-body-m text-muted-foreground">
          {t({ en: "How your posts and profile did", km: "ការបង្ហោះ និងប្រវត្តិរូបរបស់អ្នកដំណើរការយ៉ាងដូចម្តេច" })}
        </p>
      </header>
    </>
  )
}
