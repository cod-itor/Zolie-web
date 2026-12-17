"use client"

import { useCallback, useState } from "react"
import Link from "next/link"

import { GoogleMark } from "@/components/auth/fields"
import { LogoMark } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useMediaQuery } from "@/hooks/use-media-query"
import { useLocale, type Copy } from "@/lib/i18n/locale"

import { GateContext, type Gate, type GateIntent } from "./auth-gate"

const TITLES: Record<GateIntent["action"], Copy> = {
  react: { en: "Join Zolie to react 💜", km: "ចូលរួម Zolie ដើម្បីប្រតិកម្ម 💜" },
  comment: { en: "Join Zolie to comment", km: "ចូលរួម Zolie ដើម្បីបញ្ចេញមតិ" },
  follow: { en: "Join Zolie to follow", km: "ចូលរួម Zolie ដើម្បីតាមដាន" },
  save: { en: "Join Zolie to save posts", km: "ចូលរួម Zolie ដើម្បីរក្សាទុកការបង្ហោះ" },
  vote: { en: "Join Zolie to vote", km: "ចូលរួម Zolie ដើម្បីបោះឆ្នោត" },
  message: { en: "Join Zolie to message", km: "ចូលរួម Zolie ដើម្បីផ្ញើសារ" },
  more: { en: "Join Zolie to see more", km: "ចូលរួម Zolie ដើម្បីមើលបន្ថែម" },
}

/**
 * Guest browsing (Figma: Guest · Join prompt). Wrap read-only pages with this:
 * actions that need an account open a join prompt instead — a centred dialog on
 * desktop, a bottom sheet on phones (the shared <Dialog> does both). Links into signed-in pages are caught too.
 */
export function GuestGate({ children }: { children: React.ReactNode }) {
  const { t, locale } = useLocale()
  const [intent, setIntent] = useState<GateIntent | null>(null)
  const [open, setOpen] = useState(false)
  const isDesktop = useMediaQuery("(min-width: 768px)", true)

  const gate = useCallback<Gate>((i) => {
    setIntent(i)
    setOpen(true)
    return true
  }, [])

  const title =
    intent?.action === "follow" && intent.name
      ? t({ en: `Join Zolie to follow ${intent.name}`, km: `ចូលរួម Zolie ដើម្បីតាមដាន ${intent.name}` })
      : t(TITLES[intent?.action ?? "more"])
  const body = t({
    en: "Guests can look around. To react, comment, follow or message, create a free account — it takes a minute.",
    km: "ភ្ញៀវអាចមើលបាន។ ដើម្បីប្រតិកម្ម បញ្ចេញមតិ តាមដាន ឬផ្ញើសារ សូមបង្កើតគណនីឥតគិតថ្លៃ — ចំណាយពេលតែមួយនាទី។",
  })

  return (
    <GateContext.Provider value={gate}>
      {/* Catch links that lead into signed-in pages (profiles, post pages, stories…) */}
      <div
        className="contents"
        onClickCapture={(e) => {
          const a = (e.target as HTMLElement).closest("a[href]")
          if (!a || a.closest("[data-guest-ok]")) return
          const href = a.getAttribute("href") ?? ""
          if (!href.startsWith("/") || /^\/(login|signup|guest|forgot-password)(\/|$|\?)/.test(href) || href === "/")
            return
          e.preventDefault()
          e.stopPropagation()
          gate({ action: "more" })
        }}
      >
        {children}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm" lang={locale} className="items-center gap-3 text-center sm:px-7 sm:pt-8">
          <LogoMark className="mx-auto mb-1 size-14" title="" />
          <DialogTitle className="text-balance [[data-slot=dialog-body]>&]:pr-0">{title}</DialogTitle>
          <DialogDescription className="text-body-m text-pretty">{body}</DialogDescription>
          <div className="mt-2 flex w-full flex-col gap-2.5">
            <Button size="lg" className="press" asChild>
              <Link href="/signup">{t({ en: "Create account", km: "បង្កើតគណនី" })}</Link>
            </Button>
            {isDesktop ? (
              <Button size="lg" variant="outline" className="press" asChild>
                <Link href="/login">{t({ en: "Log in", km: "ចូល" })}</Link>
              </Button>
            ) : (
              <Button size="lg" variant="outline" className="press" asChild>
                <Link href="/signup">
                  <GoogleMark /> {t({ en: "Continue with Google", km: "បន្តជាមួយ Google" })}
                </Link>
              </Button>
            )}
          </div>
          {isDesktop ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mx-auto mt-1 rounded-full px-3 py-1.5 text-label-m text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
            >
              {t({ en: "Keep browsing", km: "បន្តមើល" })}
            </button>
          ) : (
            <Link
              href="/login"
              className="mx-auto mt-1 rounded-full px-3 py-1.5 text-label-m text-brand-text outline-none hover:underline focus-visible:shadow-focus"
            >
              {t({ en: "I already have an account", km: "ខ្ញុំមានគណនីរួចហើយ" })}
            </Link>
          )}
        </DialogContent>
      </Dialog>
    </GateContext.Provider>
  )
}
