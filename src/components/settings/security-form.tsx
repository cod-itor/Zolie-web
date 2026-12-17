"use client"

/**
 * Password & security.
 *   Change password: Firebase reauthenticate(current) + updatePassword(next) via authClient.
 *   Log out everywhere else: POST /me/sessions/revoke. That also revokes THIS browser's Firebase session, so:
 *     - if the password was just typed (here or in the change-password form), sign in again silently
 *       (POST /auth/password-login → custom token → Firebase);
 *     - otherwise sign out and go to /login with a clear message.
 */
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, Lock, LogOut, ShieldCheck } from "lucide-react"

import { PasswordField, StrengthMeter } from "@/components/auth/fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { api, errorMessage, hasCode } from "@/lib/api"
import { authClient } from "@/lib/auth/auth-client"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

import { LoginActivity } from "./account-privacy"
import { SettingsCard, SettingsPage } from "./settings-ui"

export function SecurityForm() {
  return (
    <SettingsPage title={{ en: "Password & security", km: "ពាក្យសម្ងាត់ និងសុវត្ថិភាព" }}>
      <ChangePassword />
      <LoginActivity />
      <RevokeSessions />
    </SettingsPage>
  )
}

function ChangePassword() {
  const { t, locale } = useLocale()
  const { account } = useSession()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [error, setError] = useState<{ field: "current" | "next"; text: string }>()
  const [busy, setBusy] = useState(false)
  const hasEmail = !!account?.email

  return (
    <form
      noValidate
      className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-5"
      lang={locale}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!current)
          return setError({
            field: "current",
            text: t({ en: "Enter your current password", km: "បញ្ចូលពាក្យសម្ងាត់បច្ចុប្បន្ន" }),
          })
        if (next.length < 8)
          return setError({ field: "next", text: t({ en: "Use at least 8 characters", km: "ប្រើយ៉ាងហោចណាស់ ៨ តួអក្សរ" }) })
        if (next === current)
          return setError({ field: "next", text: t({ en: "Pick a new password", km: "ជ្រើសពាក្យសម្ងាត់ថ្មី" }) })
        setError(undefined)
        setBusy(true)
        try {
          await authClient().reauthenticate(current)
        } catch (err) {
          setBusy(false)
          return setError({
            field: "current",
            text: hasCode(err, "INVALID_CREDENTIALS")
              ? t({ en: "That’s not your current password", km: "នេះមិនមែនជាពាក្យសម្ងាត់បច្ចុប្បន្នទេ" })
              : errorMessage(err, locale),
          })
        }
        try {
          await authClient().updatePassword(next)
          setCurrent("")
          setNext("")
          toast.success(t({ en: "Password changed", km: "បានប្តូរពាក្យសម្ងាត់" }), {
            description: t({
              en: "Other devices stay logged in until you log them out below.",
              km: "ឧបករណ៍ផ្សេងនៅតែចូល រហូតដល់អ្នកចាកចេញពួកវាខាងក្រោម។",
            }),
          })
        } catch (err) {
          setError({ field: "next", text: errorMessage(err, locale) })
        } finally {
          setBusy(false)
        }
      }}
    >
      <div>
        <h2 className="text-title-m">{t({ en: "Change password", km: "ប្តូរពាក្យសម្ងាត់" })}</h2>
        {!hasEmail && (
          <p className="text-caption text-faint">
            {t({
              en: "This account signs in without a password (Google or email code).",
              km: "គណនីនេះចូលដោយគ្មានពាក្យសម្ងាត់ (Google ឬលេខកូដអ៊ីមែល)។",
            })}
          </p>
        )}
      </div>
      <PasswordField
        label={t({ en: "Current password", km: "ពាក្យសម្ងាត់បច្ចុប្បន្ន" })}
        name="current"
        icon={Lock}
        autoComplete="current-password"
        value={current}
        disabled={!hasEmail}
        onChange={(e) => setCurrent(e.target.value)}
        error={error?.field === "current" ? error.text : undefined}
      />
      <PasswordField
        label={t({ en: "New password", km: "ពាក្យសម្ងាត់ថ្មី" })}
        name="new"
        icon={Lock}
        autoComplete="new-password"
        value={next}
        disabled={!hasEmail}
        onChange={(e) => setNext(e.target.value)}
        error={error?.field === "next" ? error.text : undefined}
      />
      <StrengthMeter value={next} />
      <Button type="submit" className="press self-end" disabled={busy || !hasEmail}>
        {busy && <Loader2 className="animate-spin" />} {t({ en: "Update password", km: "ធ្វើបច្ចុប្បន្នភាពពាក្យសម្ងាត់" })}
      </Button>
    </form>
  )
}

/** "Log out of all other devices" with an optional password to stay signed in here. */
export function RevokeSessions() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { me, account, signOut } = useSession()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function revoke() {
    setBusy(true)
    setError(undefined)
    // Check the password first, so a typo doesn't log this browser out
    if (password) {
      try {
        await authClient().reauthenticate(password)
      } catch (err) {
        setBusy(false)
        return setError(
          hasCode(err, "INVALID_CREDENTIALS")
            ? t({ en: "That password isn’t right", km: "ពាក្យសម្ងាត់មិនត្រឹមត្រូវ" })
            : errorMessage(err, locale),
        )
      }
    }
    try {
      await api.me.revokeOtherSessions()
    } catch (err) {
      setBusy(false)
      return setError(errorMessage(err, locale))
    }
    // This browser's refresh token was revoked too
    if (password && me) {
      try {
        const { customToken } = await api.auth.passwordLogin(account?.email ?? me.username, password)
        await authClient().signInWithCustomToken(customToken)
        setOpen(false)
        setPassword("")
        setBusy(false)
        toast.success(t({ en: "Logged out of every other device", km: "បានចាកចេញពីឧបករណ៍ផ្សេងទាំងអស់" }))
        return
      } catch {
        // fall through to a clean sign-out
      }
    }
    await signOut()
    toast(t({ en: "Logged out everywhere", km: "បានចាកចេញពីគ្រប់ទីកន្លែង" }), {
      description: t({
        en: "All sessions ended, including this one. Log in again to continue.",
        km: "វគ្គទាំងអស់បានបញ្ចប់ រួមទាំងវគ្គនេះ។ សូមចូលម្តងទៀត។",
      }),
    })
    router.replace("/login")
  }

  return (
    <SettingsCard
      title={{ en: "Where you’re logged in", km: "កន្លែងដែលអ្នកបានចូល" }}
      description={{
        en: "Lost a phone or used a shared computer? Log out everywhere else.",
        km: "បាត់ទូរសព្ទ ឬប្រើកុំព្យូទ័ររួម? ចាកចេញពីកន្លែងផ្សេងទាំងអស់។",
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-label-s text-success">
          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
          {t({ en: "This browser is signed in", km: "កម្មវិធីរុករកនេះបានចូល" })}
        </p>
        <Button variant="outline" className="press" onClick={() => setOpen(true)}>
          <LogOut /> {t({ en: "Log out other devices", km: "ចាកចេញពីឧបករណ៍ផ្សេង" })}
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (busy) return
          setOpen(o)
          if (!o) {
            setPassword("")
            setError(undefined)
          }
        }}
      >
        <DialogContent size="sm" lang={locale}>
          <DialogTitle>{t({ en: "Log out of other devices?", km: "ចាកចេញពីឧបករណ៍ផ្សេង?" })}</DialogTitle>
          <DialogDescription className="text-body-m text-muted-foreground">
            {account?.email
              ? t({
                  en: "Every session ends, including this one. Enter your password to stay logged in here.",
                  km: "វគ្គទាំងអស់នឹងបញ្ចប់ រួមទាំងវគ្គនេះ។ បញ្ចូលពាក្យសម្ងាត់ ដើម្បីនៅតែចូលនៅទីនេះ។",
                })
              : t({
                  en: "Every session ends, including this one. You’ll need to log in again.",
                  km: "វគ្គទាំងអស់នឹងបញ្ចប់ រួមទាំងវគ្គនេះ។ អ្នកត្រូវចូលម្តងទៀត។",
                })}
          </DialogDescription>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              void revoke()
            }}
          >
            {account?.email && (
              <PasswordField
                label={t({ en: "Password (optional)", km: "ពាក្យសម្ងាត់ (ស្រេចចិត្ត)" })}
                name="password"
                icon={Lock}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={error}
              />
            )}
            {!account?.email && error && (
              <p role="alert" className="text-caption text-danger">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" className="press" disabled={busy} onClick={() => setOpen(false)}>
                {t({ en: "Cancel", km: "បោះបង់" })}
              </Button>
              <Button type="submit" variant="destructive" className="press" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {password
                  ? t({ en: "Log out others", km: "ចាកចេញពីឧបករណ៍ផ្សេង" })
                  : t({ en: "Log out everywhere", km: "ចាកចេញពីគ្រប់ទីកន្លែង" })}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  )
}
