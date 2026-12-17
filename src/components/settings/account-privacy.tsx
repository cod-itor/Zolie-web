"use client"

/**
 * Account & privacy (V9/V10):
 *   Muted accounts      GET /me/muted · DELETE /users/{id}/mute
 *   Restricted accounts GET /me/restricted · DELETE /users/{id}/restrict
 *   Hidden words        GET / PUT /me/hidden-words {words, hideOffensive}
 *   Login activity      GET /me/login-activity · POST /me/login-activity/{id}/not-me
 *   Download my data    GET / POST /me/data-export
 *   Deactivate          POST /me/deactivate → sign out locally (the next GET /me reactivates)
 */
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import {
  Download,
  Globe,
  KeyRound,
  Laptop,
  Loader2,
  MessageSquareOff,
  PauseCircle,
  Plus,
  ShieldAlert,
  Smartphone,
  VolumeX,
  X,
} from "lucide-react"

import { warmProfile } from "@/components/profile/followers-list"
import { relationKeys } from "@/components/profile/mute-restrict"
import { PeopleRowsSkeleton, PersonRowSkeleton, SettingsCardSkeleton } from "@/components/profile/page-skeletons"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, ListFooter } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { api, errorMessage } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { optimistic } from "@/lib/api/optimistic"
import { useSession } from "@/lib/auth/session"
import { dateTime } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { DataExportResponse, HiddenWordsResponse, UserSummaryResponse } from "@/types/api"

import { ToggleRow } from "./settings-controls"
import { SettingsCard, SettingsPage } from "./settings-ui"

// ── Muted / restricted lists ──────────────────────────────────────

function PersonRow({
  u,
  detail,
  action,
  collapsed,
}: {
  u: UserSummaryResponse
  detail?: string
  action: React.ReactNode
  collapsed?: boolean
}) {
  return (
    <li data-collapsed={collapsed ? "true" : undefined} className="collapsible">
      <div className="flex min-h-0 items-center gap-3 overflow-hidden py-2.5">
        <Link
          href={`/u/${u.username}`}
          onMouseEnter={() => warmProfile(u.username)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
        >
          <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-s">{u.displayName}</span>
            <span className="block truncate text-caption text-faint">{detail ?? `@${u.username}`}</span>
          </span>
        </Link>
        {action}
      </div>
    </li>
  )
}

export function MutedAccounts() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const list = useCursorList(relationKeys.muted, (cursor) => api.me.muted({ cursor, limit: 30 }))
  const [leaving, setLeaving] = useState<string[]>([])
  const what = (m: { posts: boolean; stories: boolean; notes: boolean }) =>
    [
      m.posts && t({ en: "posts", km: "ការបង្ហោះ" }),
      m.stories && t({ en: "stories", km: "រឿង" }),
      m.notes && t({ en: "notes", km: "កំណត់ចំណាំ" }),
    ]
      .filter(Boolean)
      .join(" · ")

  return (
    <SettingsPage title={{ en: "Muted accounts", km: "គណនីដែលបានបិទសំឡេង" }} backHref="/settings/privacy">
      <SettingsCard description={{ en: "They don’t know you muted them.", km: "គេមិនដឹងថាអ្នកបានបិទសំឡេងគេទេ។" }}>
        <div className="mt-2">
          {list.isLoading ? (
            <PeopleRowsSkeleton n={3} />
          ) : list.error && list.items.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
          ) : list.items.length === 0 ? (
            <EmptyState
              className="animate-fade-in py-8"
              icon={<VolumeX />}
              title={t({ en: "No one is muted", km: "គ្មាននរណាត្រូវបានបិទសំឡេង" })}
              description={t({
                en: "Mute someone from the ⋯ menu on their profile.",
                km: "បិទសំឡេងនរណាម្នាក់ពីម៉ឺនុយ ⋯ លើប្រវត្តិរូបរបស់គេ។",
              })}
            />
          ) : (
            <ul className="flex flex-col">
              {list.items.map((m) => (
                <PersonRow
                  key={m.user.id}
                  u={m.user}
                  detail={what(m)}
                  collapsed={leaving.includes(m.user.id)}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      className="press max-md:h-11"
                      onClick={() => {
                        const before = list.items
                        void optimistic({
                          apply: () => {
                            setLeaving((l) => [...l, m.user.id])
                            setTimeout(() => list.update((items) => items.filter((x) => x.user.id !== m.user.id)), 220)
                          },
                          rollback: () => {
                            setLeaving((l) => l.filter((x) => x !== m.user.id))
                            list.update(() => before)
                          },
                          request: () => api.users.unmute(m.user.id),
                          onSuccess: () => void mutate(relationKeys.mutedLookup),
                          failMessage: t({ en: "Couldn’t unmute", km: "មិនអាចបើកសំឡេងវិញបានទេ" }),
                          locale,
                        })
                      }}
                    >
                      {t({ en: "Unmute", km: "បើកសំឡេងវិញ" })}
                    </Button>
                  }
                />
              ))}
            </ul>
          )}
          <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
        </div>
      </SettingsCard>
    </SettingsPage>
  )
}

export function RestrictedAccounts() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const list = useCursorList(relationKeys.restricted, (cursor) => api.me.restricted({ cursor, limit: 30 }))
  const [leaving, setLeaving] = useState<string[]>([])
  return (
    <SettingsPage title={{ en: "Restricted accounts", km: "គណនីដែលបានកំហិត" }} backHref="/settings/privacy">
      <SettingsCard
        description={{
          en: "Their new comments on your posts wait for your approval, and they don’t see when you’ve read their messages.",
          km: "មតិថ្មីរបស់គេលើការបង្ហោះរបស់អ្នក រង់ចាំការអនុម័ត ហើយគេមិនឃើញថាអ្នកបានអានសាររបស់គេទេ។",
        }}
      >
        <div className="mt-2">
          {list.isLoading ? (
            <PeopleRowsSkeleton n={3} />
          ) : list.error && list.items.length === 0 ? (
            <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
          ) : list.items.length === 0 ? (
            <EmptyState
              className="animate-fade-in py-8"
              icon={<ShieldAlert />}
              title={t({ en: "No one is restricted", km: "គ្មាននរណាត្រូវបានកំហិត" })}
              description={t({
                en: "Restrict someone from the ⋯ menu on their profile.",
                km: "កំហិតនរណាម្នាក់ពីម៉ឺនុយ ⋯ លើប្រវត្តិរូបរបស់គេ។",
              })}
            />
          ) : (
            <ul className="flex flex-col">
              {list.items.map((u) => (
                <PersonRow
                  key={u.id}
                  u={u}
                  collapsed={leaving.includes(u.id)}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      className="press max-md:h-11"
                      onClick={() => {
                        const before = list.items
                        void optimistic({
                          apply: () => {
                            setLeaving((l) => [...l, u.id])
                            setTimeout(() => list.update((items) => items.filter((x) => x.id !== u.id)), 220)
                          },
                          rollback: () => {
                            setLeaving((l) => l.filter((x) => x !== u.id))
                            list.update(() => before)
                          },
                          request: () => api.users.unrestrict(u.id),
                          onSuccess: () => void mutate(relationKeys.restrictedLookup),
                          failMessage: t({ en: "Couldn’t unrestrict", km: "មិនអាចឈប់កំហិតបានទេ" }),
                          locale,
                        })
                      }}
                    >
                      {t({ en: "Unrestrict", km: "ឈប់កំហិត" })}
                    </Button>
                  }
                />
              ))}
            </ul>
          )}
          <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
        </div>
      </SettingsCard>
    </SettingsPage>
  )
}

// ── Hidden words ──────────────────────────────────────────────────

const WORD_MAX = 50
const WORDS_MAX = 100
const hiddenKey = ["hidden-words"] as const

export function HiddenWords() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const { data, error, isLoading, mutate: reload } = useApi(hiddenKey, () => api.me.hiddenWords())
  const [draft, setDraft] = useState("")

  async function save(next: HiddenWordsResponse) {
    const before = data
    void mutate(hiddenKey, next, { revalidate: false })
    try {
      const res = await api.me.setHiddenWords(next)
      void mutate(hiddenKey, res, { revalidate: false })
    } catch (e) {
      void mutate(hiddenKey, before, { revalidate: false })
      toast.error(t({ en: "Couldn’t save hidden words", km: "មិនអាចរក្សាទុកពាក្យលាក់បានទេ" }), {
        description: errorMessage(e, locale),
      })
    }
  }

  function add() {
    const w = draft.trim().slice(0, WORD_MAX)
    if (!w || !data) return
    if (data.words.some((x) => x.toLowerCase() === w.toLowerCase())) return setDraft("")
    if (data.words.length >= WORDS_MAX) {
      toast(t({ en: "You can hide up to 100 words", km: "អ្នកអាចលាក់បានរហូតដល់ ១០០ ពាក្យ" }))
      return
    }
    setDraft("")
    void save({ ...data, words: [...data.words, w] })
  }

  return (
    <SettingsPage title={{ en: "Hidden words", km: "ពាក្យដែលលាក់" }} backHref="/settings/privacy">
      {isLoading && !data ? (
        <>
          <SettingsCardSkeleton rows={1} />
          <SettingsCardSkeleton rows={2} />
        </>
      ) : !data ? (
        <InlineError error={error} onRetry={() => void reload()} />
      ) : (
        <>
          <SettingsCard>
            <ToggleRow
              icon={<MessageSquareOff />}
              title={t({ en: "Hide offensive comments", km: "លាក់មតិប្រមាថ" })}
              description={t({
                en: "Also hide comments and message requests with common offensive words",
                km: "លាក់មតិ និងសំណើសារដែលមានពាក្យប្រមាថទូទៅផងដែរ",
              })}
              checked={data.hideOffensive}
              onChange={(v) => void save({ ...data, hideOffensive: v })}
            />
          </SettingsCard>
          <SettingsCard
            title={{ en: "Your hidden words", km: "ពាក្យដែលអ្នកលាក់" }}
            description={{
              en: "Comments with these words are held for you to review. Words, phrases or emojis.",
              km: "មតិដែលមានពាក្យទាំងនេះ នឹងរង់ចាំអ្នកពិនិត្យ។ ពាក្យ ឃ្លា ឬរូបអារម្មណ៍។",
            }}
          >
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                add()
              }}
            >
              <label htmlFor="hidden-word" className="sr-only">
                {t({ en: "Add a word", km: "បន្ថែមពាក្យ" })}
              </label>
              <Input
                id="hidden-word"
                value={draft}
                maxLength={WORD_MAX}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t({ en: "Add a word or phrase", km: "បន្ថែមពាក្យ ឬឃ្លា" })}
              />
              <Button type="submit" className="press" disabled={!draft.trim()}>
                <Plus /> {t({ en: "Add", km: "បន្ថែម" })}
              </Button>
            </form>
            {data.words.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {data.words.map((w) => (
                  <li
                    key={w}
                    className="flex h-9 animate-scale-in items-center gap-1 rounded-full bg-subtle pr-1 pl-3 text-label-m"
                  >
                    {w}
                    <button
                      type="button"
                      aria-label={t({ en: `Remove “${w}”`, km: `ដក “${w}”` })}
                      onClick={() => void save({ ...data, words: data.words.filter((x) => x !== w) })}
                      className="flex size-7 press items-center justify-center rounded-full outline-none hover:bg-pressed focus-visible:shadow-focus"
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SettingsCard>
        </>
      )}
    </SettingsPage>
  )
}

// ── Login activity ────────────────────────────────────────────────

export function LoginActivity() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { signOut } = useSession()
  const list = useCursorList(["login-activity"], (cursor) => api.me.loginActivity({ cursor, limit: 20 }))
  const [busy, setBusy] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const how = {
    password: { en: "Password", km: "ពាក្យសម្ងាត់" },
    email_code: { en: "Email code", km: "លេខកូដអ៊ីមែល" },
    device: { en: "Saved login", km: "ការចូលដែលបានរក្សាទុក" },
  }

  async function notMe(id: string) {
    setBusy(id)
    try {
      const res = await api.me.loginNotMe(id)
      setDone(res.message || t({ en: "Every device was logged out.", km: "ឧបករណ៍ទាំងអស់ត្រូវបានចាកចេញ។" }))
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setBusy(null)
    }
  }

  return (
    <SettingsCard
      title={{ en: "Login activity", km: "សកម្មភាពចូល" }}
      description={{ en: "Recent logins to your account", km: "ការចូលគណនីរបស់អ្នកថ្មីៗ" }}
    >
      {list.isLoading ? (
        <PeopleRowsSkeleton n={3} />
      ) : list.error && list.items.length === 0 ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <p className="py-4 text-body-m text-muted-foreground">{t({ en: "No logins yet.", km: "មិនទាន់មានការចូល។" })}</p>
      ) : (
        <ul className="flex flex-col">
          {list.items.map((e) => {
            const Icon = e.platform === "web" ? Laptop : e.platform === "unknown" ? Globe : Smartphone
            return (
              <li
                key={e.id}
                className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"
                lang={locale}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-subtle">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-title-s">
                    <span className="truncate">{e.deviceName || t({ en: "Unknown device", km: "ឧបករណ៍មិនស្គាល់" })}</span>
                    {e.current && (
                      <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-label-s text-success">
                        {t({ en: "This device", km: "ឧបករណ៍នេះ" })}
                      </span>
                    )}
                    {e.newDevice && (
                      <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-label-s text-on-soft">
                        {t({ en: "New device", km: "ឧបករណ៍ថ្មី" })}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-caption text-faint">
                    {[t(how[e.method]), e.network].filter(Boolean).join(" · ")} ·{" "}
                    <RelativeTime iso={e.createdAt} long />
                  </span>
                </span>
                {e.current ? null : e.disowned ? (
                  <span className="shrink-0 text-label-s text-danger">{t({ en: "Reported", km: "បានរាយការណ៍" })}</span>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 press text-danger max-md:h-11"
                    disabled={busy !== null}
                    onClick={() => void notMe(e.id)}
                  >
                    {busy === e.id && <Loader2 className="animate-spin" />}{" "}
                    {t({ en: "This wasn’t me", km: "នេះមិនមែនខ្ញុំទេ" })}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <ListFooter list={list} />
      <Dialog
        open={done !== null}
        onOpenChange={(o) => {
          if (!o) {
            void signOut().then(() => router.replace("/login"))
          }
        }}
      >
        <DialogContent className="sm:max-w-[440px]" lang={locale}>
          <DialogTitle>{t({ en: "We logged out every device", km: "យើងបានចាកចេញពីឧបករណ៍ទាំងអស់" })}</DialogTitle>
          <DialogDescription className="text-body-m text-muted-foreground">
            {t({
              en: "Including this one. Log in again and change your password so whoever it was can’t get back in.",
              km: "រួមទាំងឧបករណ៍នេះ។ សូមចូលម្តងទៀត ហើយប្តូរពាក្យសម្ងាត់ ដើម្បីកុំឲ្យអ្នកនោះចូលបានទៀត។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button className="press" onClick={() => void signOut().then(() => router.replace("/forgot-password"))}>
              <KeyRound /> {t({ en: "Change password", km: "ប្តូរពាក្យសម្ងាត់" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  )
}

// ── Download my data ──────────────────────────────────────────────

const exportKey = ["data-export"] as const
const MB = (n: number) => `${(n / 1024 / 1024).toFixed(n > 10 * 1024 * 1024 ? 0 : 1)} MB`

export function DataExport() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const busyStates = new Set(["queued", "running"])
  const {
    data,
    error,
    isLoading,
    mutate: reload,
  } = useApi(exportKey, () => api.me.dataExport(), {
    // While the file is being made, check back every 10 s (stops on its own when ready)
    refreshInterval: (d?: DataExportResponse) => (d && busyStates.has(d.status) ? 10_000 : 0),
  })
  const [asking, setAsking] = useState(false)
  // Captured once per mount (render must stay pure); the 24 h limit comes from the server anyway
  const [now] = useState(() => Date.now())
  const canAsk = !data?.nextAllowedAt || Date.parse(data.nextAllowedAt) <= now

  async function ask() {
    setAsking(true)
    try {
      const res = await api.me.requestDataExport()
      void mutate(exportKey, res, { revalidate: false })
      toast.success(t({ en: "We’re preparing your data", km: "យើងកំពុងរៀបចំទិន្នន័យរបស់អ្នក" }))
    } catch (e) {
      toast.error(errorMessage(e, locale))
    } finally {
      setAsking(false)
    }
  }

  return (
    <SettingsCard
      title={{ en: "Download my data", km: "ទាញយកទិន្នន័យរបស់ខ្ញុំ" }}
      description={{
        en: "A copy of your profile, posts, clips and messages. The link works for 48 hours.",
        km: "ច្បាប់ចម្លងប្រវត្តិរូប ការបង្ហោះ ក្លីប និងសារ។ តំណប្រើបាន ៤៨ ម៉ោង។",
      }}
    >
      {isLoading && !data ? (
        <div className="h-11 animate-pulse rounded-full bg-subtle" />
      ) : error && !data ? (
        <InlineError compact error={error} onRetry={() => void reload()} />
      ) : (
        <div className="flex flex-wrap items-center gap-3" lang={locale}>
          <p className="min-w-0 flex-1 text-body-s text-muted-foreground">
            {!data || data.status === "none"
              ? t({ en: "You haven’t asked for a copy yet.", km: "អ្នកមិនទាន់បានស្នើច្បាប់ចម្លងទេ។" })
              : data.status === "queued" || data.status === "running"
                ? t({
                    en: `Asked ${dateTime(data.requestedAt!, "en")}. It’s being prepared — usually a few minutes.`,
                    km: `បានស្នើ ${dateTime(data.requestedAt!, "km")}។ កំពុងរៀបចំ — ជាធម្មតាពីរបីនាទី។`,
                  })
                : data.status === "ready"
                  ? t({
                      en: `Ready${data.sizeBytes ? ` (${MB(data.sizeBytes)})` : ""}. Link works until ${dateTime(data.expiresAt!, "en")}.`,
                      km: `រួចរាល់${data.sizeBytes ? ` (${MB(data.sizeBytes)})` : ""}។ តំណប្រើបានរហូតដល់ ${dateTime(data.expiresAt!, "km")}។`,
                    })
                  : data.status === "failed"
                    ? t({ en: "Preparing your copy failed. Ask again.", km: "ការរៀបចំបរាជ័យ។ សូមស្នើម្តងទៀត។" })
                    : t({ en: "Your last link expired.", km: "តំណចុងក្រោយបានផុតកំណត់។" })}
            {!canAsk && data?.nextAllowedAt && data.status !== "ready" && (
              <>
                {" "}
                {t({
                  en: `You can ask again ${dateTime(data.nextAllowedAt, "en")}.`,
                  km: `អ្នកអាចស្នើម្តងទៀតនៅ ${dateTime(data.nextAllowedAt, "km")}។`,
                })}
              </>
            )}
          </p>
          {data?.status === "ready" && data.downloadUrl ? (
            <Button asChild className="press max-md:h-11">
              <a href={data.downloadUrl} rel="noreferrer">
                <Download /> {t({ en: "Download", km: "ទាញយក" })}
              </a>
            </Button>
          ) : data?.status === "queued" || data?.status === "running" ? (
            <Button disabled variant="outline" className="max-md:h-11">
              <Loader2 className="animate-spin" /> {t({ en: "Preparing…", km: "កំពុងរៀបចំ…" })}
            </Button>
          ) : (
            <Button
              variant="outline"
              className="press max-md:h-11"
              disabled={asking || !canAsk}
              onClick={() => void ask()}
            >
              {asking ? <Loader2 className="animate-spin" /> : <Download />}{" "}
              {t({ en: "Ask for a copy", km: "ស្នើច្បាប់ចម្លង" })}
            </Button>
          )}
        </div>
      )}
    </SettingsCard>
  )
}

// ── Deactivate ────────────────────────────────────────────────────

export function Deactivate() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { signOut } = useSession()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  return (
    <SettingsCard
      title={{ en: "Take a break", km: "សម្រាកមួយរយៈ" }}
      description={{
        en: "Deactivating hides your profile, posts and clips. Nothing is deleted.",
        km: "ការបិទគណនីបណ្តោះអាសន្ន លាក់ប្រវត្តិរូប ការបង្ហោះ និងក្លីប។ គ្មានអ្វីត្រូវបានលុបទេ។",
      }}
    >
      <div>
        <Button variant="outline" className="press max-md:h-11" onClick={() => setOpen(true)}>
          <PauseCircle /> {t({ en: "Deactivate account", km: "បិទគណនីបណ្តោះអាសន្ន" })}
        </Button>
      </div>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="sm:max-w-[440px]" lang={locale}>
          <DialogTitle>{t({ en: "Deactivate your account?", km: "បិទគណនីបណ្តោះអាសន្ន?" })}</DialogTitle>
          <DialogDescription className="text-body-m text-muted-foreground">
            {t({
              en: "Your profile, posts and clips are hidden until you come back. Logging in again reactivates everything — nothing is deleted.",
              km: "ប្រវត្តិរូប ការបង្ហោះ និងក្លីបរបស់អ្នកនឹងត្រូវលាក់ រហូតដល់អ្នកត្រឡប់មកវិញ។ ការចូលម្តងទៀតនឹងបើកអ្វីៗទាំងអស់ — គ្មានអ្វីត្រូវបានលុបទេ។",
            })}
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" className="press" disabled={busy} onClick={() => setOpen(false)}>
              {t({ en: "Cancel", km: "បោះបង់" })}
            </Button>
            <Button
              variant="destructive"
              className="press"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  await api.me.deactivate()
                  await signOut()
                  toast(
                    t({
                      en: "Your account is deactivated. Log in any time to come back.",
                      km: "គណនីរបស់អ្នកត្រូវបានបិទបណ្តោះអាសន្ន។ ចូលពេលណាក៏បានដើម្បីត្រឡប់មកវិញ។",
                    }),
                  )
                  router.replace("/")
                } catch (e) {
                  toast.error(errorMessage(e, locale))
                  setBusy(false)
                }
              }}
            >
              {busy && <Loader2 className="animate-spin" />} {t({ en: "Deactivate", km: "បិទបណ្តោះអាសន្ន" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  )
}
