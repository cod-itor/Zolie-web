"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, EyeOff, Flag, Heart, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"

/** Sneh age gate (Figma: Sneh · Age gate · Desktop). */
export function AgeGate() {
  const [agree, setAgree] = useState(false)
  return (
    <div className="mx-auto max-w-[480px] rounded-[32px] border border-line bg-surface p-6 text-center shadow-md md:p-10">
      <span className="mx-auto flex size-[88px] items-center justify-center rounded-full bg-pink-soft text-pink">
        <Heart className="size-10" />
      </span>
      <h1 className="mt-5 text-h2">Sneh is an 18+ space</h1>
      <p className="mt-2 text-body-m text-muted-foreground">
        Your date of birth (12 Jun 1999) says you can join. Before you start, a few ground rules:
      </p>
      <ul className="mt-5 flex flex-col gap-3 rounded-[20px] bg-subtle p-5 text-left text-body-s">
        {[
          [ShieldCheck, "Only adults. We remove anyone under 18."],
          [EyeOff, "Your Sneh profile is hidden from people you follow if you want."],
          [Heart, "Be kind. One intro a day, no spam."],
          [Flag, "Report anything that feels off — we review every report."],
        ].map(([Icon, t]) => {
          const I = Icon as typeof Heart
          return (
            <li key={t as string} className="flex gap-3">
              <I className="size-[18px] shrink-0 text-brand-text" /> {t as string}
            </li>
          )
        })}
      </ul>
      <label className="mt-5 flex items-center gap-2.5 text-left text-body-m">
        <Checkbox checked={agree} onCheckedChange={(c) => setAgree(c === true)} />
        I’m 18 or older and I agree to the Sneh guidelines
      </label>
      <Button size="lg" className="mt-5 w-full" disabled={!agree} asChild={agree}>
        {agree ? (
          <Link href="/sneh/setup">
            Set up my dating profile <ArrowRight />
          </Link>
        ) : (
          <span>
            Set up my dating profile <ArrowRight />
          </span>
        )}
      </Button>
      <Link
        href="/home"
        className="mt-3 inline-block text-label-m text-muted-foreground hover:text-foreground hover:underline"
      >
        Not now
      </Link>
    </div>
  )
}
