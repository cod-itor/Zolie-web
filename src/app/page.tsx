import type { Metadata } from "next"

import { Bilingual } from "@/components/landing/bilingual"
import { MadeInCambodia } from "@/components/landing/cambodia"
import { JoinCta, SiteFooter } from "@/components/landing/closing"
import { Features } from "@/components/landing/features"
import { Hero } from "@/components/landing/hero"
import s from "@/components/landing/landing.module.css"
import { LANG_BOOT_SCRIPT, LangProvider } from "@/components/landing/language"
import { PlacesMarquee } from "@/components/landing/marquee"
import { LandingMotion } from "@/components/landing/motion"
import { AnnouncementBar, SiteHeader } from "@/components/landing/nav"
import { Safety } from "@/components/landing/safety"
import { SnehSpotlight } from "@/components/landing/sneh"
import { T } from "@/components/landing/t"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = {
  title: { absolute: "Zolie — One app for everything Cambodia shares" },
}

export default function LandingPage() {
  return (
    <LangProvider>
      {/* Applies the saved language before the first paint (both languages are in the HTML; CSS shows one) */}
      <script dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
      <div data-landing className={`${s.root} bg-ink`}>
        <a
          href="#main"
          className={`${s.skip} rounded-full bg-white px-4 py-2 text-label-m text-ink shadow-lg outline-none focus-visible:shadow-focus`}
        >
          <T en="Skip to content" km="រំលងទៅខ្លឹមសារ" />
        </a>
        <AnnouncementBar />
        <SiteHeader />
        <main id="main">
          <Hero />
          <PlacesMarquee />
          <Features />
          <SnehSpotlight />
          <Safety />
          <Bilingual />
          <MadeInCambodia />
          <JoinCta />
        </main>
        <SiteFooter />
        <LandingMotion />
      </div>
    </LangProvider>
  )
}
