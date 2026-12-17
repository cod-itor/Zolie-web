"use client"

/**
 * Route-level 404 and error screens, in both languages, so every dead end still looks like Zolie:
 *   <NotFoundState variant="page" />  root 404 (unknown URL) — big "404" inside the app frame
 *   <NotFoundState />                 notFound() inside the app (deleted post, unknown profile…) — card like the per-page ones
 *   <RouteErrorState retry={…} />     a page in the app failed to render (offline-aware)
 */
import { Compass, RotateCw, WifiOff } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { NotFoundActions } from "@/components/layout/not-found-actions"
import { EmptyState, Surface } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/lib/i18n/locale"

export function NotFoundState({ variant = "inline" }: { variant?: "page" | "inline" }) {
  const { t, locale } = useLocale()

  if (variant === "inline") {
    return (
      <Surface className="mx-auto w-full max-w-[640px]">
        <EmptyState
          icon={<Compass />}
          title={t({ en: "This isn’t here anymore", km: "មិនមាននៅទីនេះទៀតទេ" })}
          description={t({
            en: "The link may be broken, or the post, profile or event was removed.",
            km: "តំណអាចខូច ឬការបង្ហោះ ប្រវត្តិរូប ឬព្រឹត្តិការណ៍ត្រូវបានលុបចោល។",
          })}
          action={<NotFoundActions size="default" />}
        />
      </Surface>
    )
  }

  return (
    <div className="flex w-full flex-col items-center text-center">
      {/* Phones have no sidebar logo here — keep the brand visible */}
      <Logo className="mb-10 md:hidden" />
      <p
        aria-hidden="true"
        className="text-[88px]/none font-extrabold tracking-[-0.06em] text-brand-text md:text-[120px]/none"
      >
        404
      </p>
      <h1
        lang={locale}
        className={locale === "km" ? "mt-5 text-km-display text-foreground" : "mt-4 text-h2 text-foreground md:text-h1"}
      >
        {t({ en: "We couldn’t find that page", km: "រកមិនឃើញទំព័រនោះទេ" })}
      </h1>
      <p lang={locale} className="mt-2 max-w-md text-body-l text-muted-foreground">
        {t({
          en: "It may have moved, or the link has a typo. Let’s get you back somewhere familiar.",
          km: "វាអាចត្រូវបានផ្លាស់ទី ឬតំណមានកំហុស។ តោះត្រឡប់ទៅកន្លែងដែលអ្នកស្គាល់វិញ។",
        })}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <NotFoundActions />
      </div>
    </div>
  )
}

export function RouteErrorState({ retry, online = true }: { retry: () => void; online?: boolean }) {
  const { t } = useLocale()
  return (
    <Surface className="mx-auto w-full max-w-[640px]">
      <EmptyState
        icon={online ? <RotateCw /> : <WifiOff />}
        title={
          online ? t({ en: "Something went wrong", km: "មានបញ្ហាអ្វីមួយ" }) : t({ en: "You’re offline", km: "គ្មានអ៊ីនធឺណិត" })
        }
        description={
          online
            ? t({
                en: "This page didn’t load properly. Try again — if it keeps happening, let us know from Help.",
                km: "ទំព័រនេះមិនបានផ្ទុកត្រឹមត្រូវទេ។ សូមព្យាយាមម្តងទៀត — បើនៅតែកើតឡើង សូមប្រាប់យើងតាម ជំនួយ។",
              })
            : t({
                en: "Check your connection. We’ll try again as soon as you’re back online.",
                km: "សូមពិនិត្យការតភ្ជាប់របស់អ្នក។ យើងនឹងព្យាយាមម្តងទៀតភ្លាមៗពេលអ្នកមានអ៊ីនធឺណិតវិញ។",
              })
        }
        action={
          <Button onClick={retry} className="press">
            <RotateCw /> {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
          </Button>
        }
      />
    </Surface>
  )
}
