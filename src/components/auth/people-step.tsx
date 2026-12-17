"use client"

/**
 * Sign-up step 5 · People to follow (after interests).
 * 6–12 suggestions with a one-line reason each, nothing pre-selected, Continue always enabled
 * (one POST /me/follows/bulk for whoever was picked), Skip goes home. If the server has no
 * suggestions the step isn't shown at all (see suggested-follows.ts).
 */
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"

import { VerifiedBadge } from "@/components/shared/bits"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { SuggestedUserResponse } from "@/types/api"

import { FormError, Heading } from "./forms"
import { fetchSuggestedFollows, SUGGESTED_FOLLOWS_KEY } from "./suggested-follows"

const MAX = 12

function finishSignup() {
  try {
    sessionStorage.removeItem("zolie-signup")
  } catch {}
}

export function PeopleToFollowForm() {
  const { t } = useLocale()
  const router = useRouter()
  const { status } = useSession()
  const { data, error: loadError } = useApi(status === "ready" ? SUGGESTED_FOLLOWS_KEY : null, fetchSuggestedFollows, {
    revalidateOnFocus: false,
  })
  const [picked, setPicked] = useState<Set<string>>(() => new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // One list in interest order, each person once
  const people = useMemo(() => {
    const seen = new Set<string>()
    const out: SuggestedUserResponse[] = []
    for (const g of data?.groups ?? [])
      for (const it of g.items)
        if (!seen.has(it.user.id) && it.user.followStatus !== "following") {
          seen.add(it.user.id)
          out.push(it)
        }
    return out.slice(0, MAX)
  }, [data])

  useEffect(() => {
    if (status === "signed-out") router.replace("/signup")
    else if (status === "needs-profile") router.replace("/signup/profile")
  }, [status, router])

  // Nothing to suggest (or the API isn't there): this step doesn't exist
  const empty = (data && people.length === 0) || !!loadError
  useEffect(() => {
    if (!empty) return
    finishSignup()
    router.replace("/home")
  }, [empty, router])

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const done = async () => {
    setBusy(true)
    setError(null)
    try {
      if (picked.size) await api.me.followMany([...picked].slice(0, 30))
      finishSignup()
      toast.success(t({ en: "Welcome to Zolie 🎉", km: "សូមស្វាគមន៍មកកាន់ Zolie 🎉" }))
      router.replace("/home")
    } catch (e) {
      setError(e)
      setBusy(false)
    }
  }

  return (
    <>
      <Heading
        title={t({ en: "People you might like", km: "មនុស្សដែលអ្នកប្រហែលជាចូលចិត្ត" })}
        sub={t({
          en: "Follow a few people to fill your feed. You can change this any time.",
          km: "តាមដានមនុស្សមួយចំនួន ដើម្បីឲ្យព័ត៌មានរបស់អ្នកមានខ្លឹមសារ។ អ្នកអាចប្តូរបានគ្រប់ពេល។",
        })}
      />
      {!data || empty ? (
        <ul aria-busy="true" className="flex flex-col gap-1">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 py-2">
              <Skeleton className="size-12 shrink-0 rounded-full" />
              <span className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3.5 w-36 rounded-full" />
                <Skeleton className="h-3 w-48 rounded-full" />
              </span>
              <Skeleton className="h-11 w-24 rounded-full" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col gap-1">
          {people.map((it, i) => {
            const on = picked.has(it.user.id)
            const reason =
              it.reason === "mutual" && it.mutualName
                ? t({ en: `Followed by ${it.mutualName}`, km: `តាមដានដោយ ${it.mutualName}` })
                : it.reasonLabel
            return (
              <li
                key={it.user.id}
                className="flex animate-enter items-center gap-3 py-2"
                style={{ "--i": Math.min(i, 8) } as React.CSSProperties}
              >
                <UserAvatar src={it.user.avatarUrl} alt="" size={48} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-title-s">{it.user.displayName}</span>
                    {(it.user.isVerified || it.user.verified) && <VerifiedBadge />}
                  </span>
                  <span className="block truncate text-body-s text-muted-foreground">{reason}</span>
                </span>
                <Button
                  type="button"
                  variant={on ? "secondary" : "outline"}
                  aria-pressed={on}
                  aria-label={
                    on
                      ? t({ en: `Unfollow ${it.user.displayName}`, km: `ឈប់តាមដាន ${it.user.displayName}` })
                      : t({ en: `Follow ${it.user.displayName}`, km: `តាមដាន ${it.user.displayName}` })
                  }
                  onClick={() => toggle(it.user.id)}
                  className={cn("h-11 min-w-24 press rounded-full px-4", on && "animate-pop")}
                >
                  {on ? <Check /> : <UserPlus />}
                  {on ? t({ en: "Following", km: "កំពុងតាមដាន" }) : t({ en: "Follow", km: "តាមដាន" })}
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <FormError error={error} className="mt-3" />
      <Button size="lg" className="mt-5 w-full press" disabled={busy || !data || empty} onClick={() => void done()}>
        {busy ? <Loader2 className="animate-spin" /> : null}
        {picked.size
          ? t({ en: `Follow ${picked.size} and continue`, km: `តាមដាន ${picked.size} ហើយបន្ត` })
          : t({ en: "Continue", km: "បន្ត" })}{" "}
        <ArrowRight />
      </Button>
      <p className="mt-3 text-center">
        <Link
          href="/home"
          onClick={finishSignup}
          className="inline-flex min-h-11 items-center text-label-m text-foreground hover:underline"
        >
          {t({ en: "Skip for now", km: "រំលងសិន" })}
        </Link>
      </p>
    </>
  )
}
