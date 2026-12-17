"use client"

import { useCallback, useState } from "react"
import Image from "next/image"
import { Calendar, Eye, Link as LinkIcon, Sparkles } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { av, photo } from "@/mocks/users"

import { AuthShell, SetupSteps, StepBar } from "./auth-shell"
import { InterestsForm, ProfileForm } from "./forms"

export function ProfileSetup() {
  const [p, setP] = useState({ username: "sreypich.k", displayName: "Sreypich Kim" })
  const onPreview = useCallback((v: typeof p) => setP(v), [])
  return (
    <AuthShell
      topPrompt="Already have an account?"
      topLink={{ label: "Log in", href: "/login" }}
      aside={
        <>
          <section className="overflow-hidden rounded-[24px] border border-line bg-surface">
            <p className="flex items-center justify-between px-4 py-3 text-overline text-muted-foreground uppercase">
              Live preview <Eye className="size-4" />
            </p>
            <div className="relative h-[68px]">
              <Image src={photo("kampot-sunset")} alt="" fill sizes="300px" className="object-cover" />
            </div>
            <div className="px-4 pb-4">
              <UserAvatar src={av("sreypich")} alt="" size={48} className="-mt-6 border-[3px] border-surface" />
              <p className="mt-2 truncate text-title-l">{p.displayName || "Your name"}</p>
              <p className="truncate text-caption text-faint">@{p.username || "username"}</p>
              <p className="mt-2 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-brand-soft px-2.5 py-1 text-label-s text-on-soft">
                <LinkIcon className="size-3" /> zolie.app/{p.username}
              </p>
              <p className="mt-2 text-body-s text-muted-foreground">
                <strong className="text-foreground">0</strong> posts · <strong className="text-foreground">0</strong>{" "}
                followers · <strong className="text-foreground">0</strong> following
              </p>
            </div>
          </section>
          <SetupSteps current={2} />
        </>
      }
    >
      <StepBar step={3} label="Your profile" />
      <ProfileForm onPreview={onPreview} />
    </AuthShell>
  )
}

const PICKS: Record<string, { img: string; title: string; by: string }> = {
  "Street food": { img: "kuyteav", title: "Best kuy teav in Toul Tom Poung", by: "@chanthy.eats" },
  "Islands & beaches": { img: "kohrong-tree", title: "Treehouse mornings on Koh Rong", by: "@malis.m" },
  Photography: { img: "angkor-sunset", title: "Angkor at 5:30 AM", by: "@dara.pp" },
  "Khmer music": { img: "temple-gold", title: "Chapei at dusk", by: "@bopha.sings" },
  "Road trips": { img: "bamboo-road", title: "Battambang by bamboo train", by: "@visal.rides" },
  "Temples & history": { img: "bayon-face", title: "The faces of Bayon", by: "@dara.pp" },
}

export function InterestsSetup() {
  const [picked, setPicked] = useState<string[]>([])
  const onChange = useCallback((v: string[]) => setPicked(v), [])
  const previews = picked.filter((p) => PICKS[p]).slice(0, 3)
  return (
    <AuthShell
      topPrompt="Already have an account?"
      topLink={{ label: "Log in", href: "/login" }}
      aside={
        <>
          <section className="rounded-[24px] border border-line bg-surface p-4">
            <h2 className="flex items-center justify-between text-title-s">
              Your feed, based on your picks <Sparkles className="size-4 text-brand-text" />
            </h2>
            <ul className="mt-3 flex flex-col gap-3" aria-live="polite">
              {previews.map((k) => (
                <li key={k} className="flex gap-3">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-[12px]">
                    <Image src={photo(PICKS[k].img)} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="inline-block rounded-full bg-brand-soft px-2 text-label-s text-on-soft">{k}</span>
                    <span className="block truncate text-title-s">{PICKS[k].title}</span>
                    <span className="block text-caption text-faint">{PICKS[k].by}</span>
                  </span>
                </li>
              ))}
              {previews.length === 0 && (
                <li className="text-body-s text-muted-foreground">Pick a few interests to preview your feed.</li>
              )}
            </ul>
            <p className="mt-3 flex items-center gap-2 rounded-[14px] bg-sun-soft px-3 py-2.5 text-label-s text-foreground">
              <Calendar className="size-4 text-sun" /> 3 events this weekend match your picks
            </p>
          </section>
          <SetupSteps current={3} />
        </>
      }
    >
      <StepBar step={4} label="Interests" />
      <InterestsForm onChange={onChange} />
    </AuthShell>
  )
}
