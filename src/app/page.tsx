import type { Metadata } from "next"

import { Hero } from "@/components/landing/hero"
import { LangProvider } from "@/components/landing/lang"
import { Features, JoinCta, MadeInCambodia, ProvinceStrip, Safety, SiteFooter } from "@/components/landing/sections"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = {
  title: { absolute: "Zolie — One app for everything Cambodia shares" },
}

export default function LandingPage() {
  return (
    <LangProvider>
      <main className="bg-ink">
        <Hero />
        <ProvinceStrip />
        <Features />
        <MadeInCambodia />
        <Safety />
        <JoinCta />
      </main>
      <SiteFooter />
    </LangProvider>
  )
}
