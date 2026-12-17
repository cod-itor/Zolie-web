"use client"

/**
 * Mute / Restrict sheets for the profile ⋯ menu (V9/V10).
 *   PUT /users/{id}/mute {posts, stories, notes} · DELETE /users/{id}/mute · GET /me/muted
 *   PUT /users/{id}/restrict · DELETE /users/{id}/restrict · GET /me/restricted
 * ProfileResponse carries no muted/restricted flag, so the current state comes from the first page of the
 * viewer's own lists (accountKeys.muted / accountKeys.restricted), which these writes keep up to date.
 */
import { useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { api, errorMessage } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import type { CursorPage, MuteResponse, UserSummaryResponse } from "@/types/api"

export const relationKeys = {
  mutedLookup: ["muted-lookup"] as const,
  restrictedLookup: ["restricted-lookup"] as const,
  muted: ["muted"] as const,
  restricted: ["restricted"] as const,
}

export type MuteFlags = { posts: boolean; stories: boolean; notes: boolean }

/**
 * Current mute/restrict state of `userId` for the viewer.
 * Uses ProfileResponse.isMutedByMe / isRestrictedByMe / mute when the API sends them (API 1eda89c+);
 * only when they're absent (older API) does it derive the state from the viewer's own lists.
 */
export function useRelation(
  userId: string,
  enabled: boolean,
  fromProfile?: { isMutedByMe?: boolean | null; isRestrictedByMe?: boolean | null; mute?: MuteFlags | null },
) {
  const hasFlags = fromProfile?.isMutedByMe !== undefined && fromProfile?.isRestrictedByMe !== undefined
  const derive = enabled && !hasFlags
  const muted = useApi(derive ? relationKeys.mutedLookup : null, () => api.me.muted({ limit: 50 }))
  const restricted = useApi(derive ? relationKeys.restrictedLookup : null, () => api.me.restricted({ limit: 50 }))
  if (hasFlags) {
    return {
      mute: fromProfile!.isMutedByMe ? (fromProfile!.mute ?? { posts: true, stories: true, notes: true }) : null,
      restricted: !!fromProfile!.isRestrictedByMe,
    }
  }
  return {
    mute: (muted.data ? (muted.data.items.find((m) => m.user.id === userId) ?? null) : undefined) as
      MuteFlags | null | undefined,
    restricted: restricted.data ? restricted.data.items.some((u) => u.id === userId) : undefined,
  }
}

function useRefreshRelations() {
  const { mutate } = useSWRConfig()
  return () => {
    void mutate(relationKeys.mutedLookup)
    void mutate(relationKeys.restrictedLookup)
    // lists + cached profiles (their isMutedByMe / isRestrictedByMe / mute fields)
    void mutate((k) => Array.isArray(k) && (k[0] === "muted" || k[0] === "restricted" || k[0] === "profile"))
  }
}

export function MuteDialog({
  user,
  current,
  open,
  onOpenChange,
}: {
  user: UserSummaryResponse
  current: MuteFlags | null | undefined
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const refresh = useRefreshRelations()
  const { mutate } = useSWRConfig()
  const first = user.displayName.split(" ")[0]
  const [flags, setFlags] = useState({ posts: true, stories: true, notes: true })
  const [busy, setBusy] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open)
      setFlags(
        current
          ? { posts: current.posts, stories: current.stories, notes: current.notes }
          : { posts: true, stories: true, notes: true },
      )
  }
  const any = flags.posts || flags.stories || flags.notes

  async function save() {
    setBusy(true)
    try {
      if (!any) {
        await api.users.unmute(user.id)
        toast(t({ en: `${first} is unmuted`, km: `បានបើកសំឡេង ${first} វិញ` }))
      } else {
        const res = await api.users.mute(user.id, flags)
        void mutate<CursorPage<MuteResponse>>(
          relationKeys.mutedLookup,
          (p) => (p ? { ...p, items: [res, ...p.items.filter((m) => m.user.id !== user.id)] } : p),
          { revalidate: false },
        )
        toast(t({ en: `${first} is muted`, km: `បានបិទសំឡេង ${first}` }))
      }
      refresh()
      onOpenChange(false)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(false)
    }
  }

  const rows: { key: keyof typeof flags; label: string }[] = [
    { key: "posts", label: t({ en: "Posts", km: "ការបង្ហោះ" }) },
    { key: "stories", label: t({ en: "Stories", km: "រឿង" }) },
    { key: "notes", label: t({ en: "Notes", km: "កំណត់ចំណាំ" }) },
  ]

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-[420px]" lang={locale}>
        <DialogTitle>{t({ en: `Mute ${first}`, km: `បិទសំឡេង ${first}` })}</DialogTitle>
        <DialogDescription className="text-body-m text-muted-foreground">
          {t({
            en: `You won’t see what you mute in your feed or stories. ${first} won’t know, and you still follow each other.`,
            km: `អ្នកនឹងមិនឃើញអ្វីដែលអ្នកបិទសំឡេង។ ${first} នឹងមិនដឹងទេ ហើយអ្នកនៅតែតាមដានគ្នា។`,
          })}
        </DialogDescription>
        <div className="flex flex-col">
          {rows.map((r) => (
            <label key={r.key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 py-1.5">
              <span className="text-title-s">{r.label}</span>
              <Switch checked={flags[r.key]} onCheckedChange={(v) => setFlags((f) => ({ ...f, [r.key]: v }))} />
            </label>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" className="press" disabled={busy} onClick={() => onOpenChange(false)}>
            {t({ en: "Cancel", km: "បោះបង់" })}
          </Button>
          <Button className="press" disabled={busy || (!any && !current)} onClick={() => void save()}>
            {busy && <Loader2 className="animate-spin" />}
            {!any ? t({ en: "Unmute", km: "បើកសំឡេងវិញ" }) : t({ en: "Save", km: "រក្សាទុក" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RestrictDialog({
  user,
  restricted,
  open,
  onOpenChange,
}: {
  user: UserSummaryResponse
  restricted: boolean
  open: boolean
  onOpenChange: (o: boolean) => void
}) {
  const { t, locale } = useLocale()
  const refresh = useRefreshRelations()
  const [busy, setBusy] = useState(false)
  const first = user.displayName.split(" ")[0]

  async function go() {
    setBusy(true)
    try {
      if (restricted) await api.users.unrestrict(user.id)
      else await api.users.restrict(user.id)
      toast(
        restricted
          ? t({ en: `${first} is no longer restricted`, km: `${first} លែងត្រូវបានកំហិតហើយ` })
          : t({ en: `${first} is restricted`, km: `${first} ត្រូវបានកំហិត` }),
      )
      refresh()
      onOpenChange(false)
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-[420px]" lang={locale}>
        <DialogTitle>
          {restricted
            ? t({ en: `Unrestrict ${first}?`, km: `ឈប់កំហិត ${first}?` })
            : t({ en: `Restrict ${first}?`, km: `កំហិត ${first}?` })}
        </DialogTitle>
        <DialogDescription asChild>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-body-m text-muted-foreground">
            <li>
              {t({
                en: `New comments from ${first} on your posts are only visible to them until you approve them.`,
                km: `មតិថ្មីពី ${first} លើការបង្ហោះរបស់អ្នក មានតែគេទេដែលឃើញ រហូតដល់អ្នកអនុម័ត។`,
              })}
            </li>
            <li>
              {t({
                en: `${first} won’t see when you’ve read their messages.`,
                km: `${first} នឹងមិនឃើញថាអ្នកបានអានសាររបស់គេទេ។`,
              })}
            </li>
            <li>
              {t({
                en: `${first} isn’t told, and you still follow each other.`,
                km: `${first} មិនត្រូវបានជូនដំណឹងទេ ហើយអ្នកនៅតែតាមដានគ្នា។`,
              })}
            </li>
          </ul>
        </DialogDescription>
        <DialogFooter>
          <Button variant="outline" className="press" disabled={busy} onClick={() => onOpenChange(false)}>
            {t({ en: "Cancel", km: "បោះបង់" })}
          </Button>
          <Button className="press" disabled={busy} onClick={() => void go()}>
            {busy && <Loader2 className="animate-spin" />}
            {restricted ? t({ en: "Unrestrict", km: "ឈប់កំហិត" }) : t({ en: "Restrict", km: "កំហិត" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
