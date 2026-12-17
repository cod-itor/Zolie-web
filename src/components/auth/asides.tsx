"use client"

import { Suspense, useCallback, useState } from "react"
import { Eye, Link as LinkIcon, Sparkles } from "lucide-react"

import { UserAvatar } from "@/components/shared/user-avatar"
import { useLocale } from "@/lib/i18n/locale"

import { AuthShell, StepBar } from "./auth-shell"
import { InterestsForm, ProfileForm } from "./forms"
import { PeopleToFollowForm } from "./people-step"

export function ProfileSetup() {
  const { t } = useLocale()
  const [p, setP] = useState<{ username: string; displayName: string; avatar?: string }>({
    username: "",
    displayName: "",
  })
  const onPreview = useCallback((v: typeof p) => setP(v), [])
  return (
    <AuthShell
      compact
      topPrompt={t({ en: "Already have an account?", km: "មានគណនីរួចហើយ?" })}
      topLink={{ label: t({ en: "Log in", km: "ចូល" }), href: "/login" }}
      aside={
        <>
          <section className="overflow-hidden rounded-[24px] border border-line bg-surface">
            <p className="flex items-center justify-between px-4 py-3 text-overline text-muted-foreground uppercase">
              {t({ en: "Live preview", km: "មើលជាមុន" })} <Eye className="size-4" />
            </p>
            <div className="h-[68px] bg-sunrise" />
            <div className="px-4 pb-4">
              <UserAvatar src={p.avatar ?? null} alt="" size={48} className="-mt-6 border-[3px] border-surface" />
              <p className="mt-2 truncate text-title-l">{p.displayName || t({ en: "Your name", km: "ឈ្មោះរបស់អ្នក" })}</p>
              <p className="truncate text-caption text-faint">@{p.username || "username"}</p>
              <p className="mt-2 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-brand-soft px-2.5 py-1 text-label-s text-on-soft">
                <LinkIcon className="size-3" /> zolie.app/{p.username || "…"}
              </p>
              <p className="mt-2 text-body-s text-muted-foreground">
                <strong className="text-foreground">0</strong> posts · <strong className="text-foreground">0</strong>{" "}
                followers · <strong className="text-foreground">0</strong> following
              </p>
            </div>
          </section>
        </>
      }
    >
      <StepBar step={2} label={{ en: "Your profile", km: "ប្រវត្តិរូប" }} />
      {/* The birth-year list depends on today's date, so the form renders at request time */}
      <Suspense>
        <ProfileForm onPreview={onPreview} />
      </Suspense>
    </AuthShell>
  )
}

export function InterestsSetup() {
  const { t } = useLocale()
  const [picked, setPicked] = useState<string[]>([])
  const onChange = useCallback((v: string[]) => setPicked(v), [])
  return (
    <AuthShell
      compact
      topPrompt={t({ en: "Already have an account?", km: "មានគណនីរួចហើយ?" })}
      topLink={{ label: t({ en: "Log in", km: "ចូល" }), href: "/login" }}
      aside={
        <>
          <section className="rounded-[24px] border border-line bg-surface p-4">
            <h2 className="flex items-center justify-between text-title-s">
              {t({ en: "Your feed, based on your picks", km: "ព័ត៌មានតាមចំណាប់អារម្មណ៍" })}{" "}
              <Sparkles className="size-4 text-brand-text" />
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2" aria-live="polite">
              {picked.map((k) => (
                <li key={k} className="animate-scale-in rounded-full bg-brand-soft px-3 py-1 text-label-s text-on-soft">
                  {k}
                </li>
              ))}
              {picked.length === 0 && (
                <li className="text-body-s text-muted-foreground">
                  {t({ en: "Pick a few interests to shape your feed.", km: "ជ្រើសចំណាប់អារម្មណ៍ខ្លះ។" })}
                </li>
              )}
            </ul>
          </section>
        </>
      }
    >
      <StepBar step={4} label={{ en: "Interests", km: "ចំណាប់អារម្មណ៍" }} />
      <Suspense>
        <InterestsForm onChange={onChange} />
      </Suspense>
    </AuthShell>
  )
}

/** Step 5 (shown only when the server has suggestions for the picked interests) */
export function PeopleSetup() {
  const { t } = useLocale()
  return (
    <AuthShell
      compact
      topPrompt={t({ en: "Already have an account?", km: "មានគណនីរួចហើយ?" })}
      topLink={{ label: t({ en: "Log in", km: "ចូល" }), href: "/login" }}
    >
      <StepBar step={5} total={5} label={{ en: "People to follow", km: "មនុស្សដែលត្រូវតាមដាន" }} />
      <Suspense>
        <PeopleToFollowForm />
      </Suspense>
    </AuthShell>
  )
}
