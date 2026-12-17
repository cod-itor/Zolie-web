"use client"

/**
 * Account: values from the session's `me` (GET /me), email verification
 * (POST /me/email-verification → code → POST /me/email-verification/confirm, then reloadAccount()),
 * and the deletion banner when me.deleteAfter is set.
 */
import { useState } from "react"
import { toast } from "sonner"
import { AtSign, BadgeCheck, Cake, CalendarDays, Loader2, Lock, Mail, Pencil, User } from "lucide-react"

import { CodeInput } from "@/components/auth/fields"
import { Button } from "@/components/ui/button"
import { api, errorMessage } from "@/lib/api"
import { longDate } from "@/lib/format"
import { useMe, useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

import { DataExport, Deactivate } from "./account-privacy"
import { DeletionBanner } from "./delete-account"
import { InfoRow, LinkRow, SettingsCard, SettingsPage } from "./settings-ui"

const fmt = (iso: string, locale: "en" | "km") => longDate(iso, locale)

export function AccountSettings() {
  const { t, locale } = useLocale()
  const me = useMe()
  return (
    <SettingsPage title={{ en: "Account", km: "គណនី" }}>
      <DeletionBanner />
      <SettingsCard title={{ en: "Profile", km: "ប្រវត្តិរូប" }}>
        <LinkRow
          icon={<Pencil />}
          title={{ en: "Edit profile", km: "កែប្រវត្តិរូប" }}
          description={{
            en: "Photo, cover, name, bio, favourite places",
            km: "រូប ក្របខាងលើ ឈ្មោះ ជីវប្រវត្តិ កន្លែងដែលចូលចិត្ត",
          }}
          href="/settings/profile"
        />
        <LinkRow
          icon={<User />}
          title={{ en: "Display name", km: "ឈ្មោះបង្ហាញ" }}
          value={me.displayName}
          href="/settings/profile"
        />
        <LinkRow
          icon={<AtSign />}
          title={{ en: "Username", km: "ឈ្មោះអ្នកប្រើ" }}
          value={`@${me.username}`}
          href="/settings/profile"
        />
        <LinkRow
          icon={<Lock />}
          title={{ en: "Account type", km: "ប្រភេទគណនី" }}
          value={me.accountType === "private" ? { en: "Private", km: "ឯកជន" } : { en: "Public", km: "សាធារណៈ" }}
          href="/settings/privacy"
        />
      </SettingsCard>
      <SettingsCard
        title={{ en: "Personal details", km: "ព័ត៌មានផ្ទាល់ខ្លួន" }}
        description={{ en: "Only you can see these", km: "មានតែអ្នកទេដែលឃើញ" }}
      >
        <InfoRow
          icon={<Mail />}
          title={{ en: "Email", km: "អ៊ីមែល" }}
          value={me.email ?? t({ en: "Not set", km: "មិនបានកំណត់" })}
        />
        {me.dateOfBirth && (
          <InfoRow icon={<Cake />} title={{ en: "Birthday", km: "ថ្ងៃកំណើត" }} value={fmt(me.dateOfBirth, locale)} />
        )}
        <InfoRow icon={<CalendarDays />} title={{ en: "Joined", km: "ចូលរួម" }} value={fmt(me.createdAt, locale)} />
      </SettingsCard>
      <EmailVerification />
      <DataExport />
      <Deactivate />
    </SettingsPage>
  )
}

function EmailVerification() {
  const { t, locale } = useLocale()
  const { account, reloadAccount } = useSession()
  const [step, setStep] = useState<"idle" | "code">("idle")
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [resendAt, setResendAt] = useState(0)

  if (!account?.email) return null
  if (account.emailVerified)
    return (
      <p
        className="flex items-center gap-2 rounded-[16px] bg-success-soft px-4 py-3 text-label-m text-success"
        lang={locale}
      >
        <BadgeCheck className="size-5" aria-hidden="true" />{" "}
        {t({ en: "Your email is verified", km: "អ៊ីមែលរបស់អ្នកត្រូវបានផ្ទៀងផ្ទាត់" })}
      </p>
    )

  async function send() {
    setBusy(true)
    setError(undefined)
    try {
      const res = await api.me.sendEmailVerification()
      setResendAt(Date.now() + res.resendAfterSeconds * 1000)
      setStep("code")
      toast.success(t({ en: `Code sent to ${account!.email}`, km: `បានផ្ញើលេខកូដទៅ ${account!.email}` }))
    } catch (e) {
      setError(errorMessage(e, locale))
    } finally {
      setBusy(false)
    }
  }

  async function confirm(value = code) {
    if (value.length !== 6) return
    setBusy(true)
    setError(undefined)
    try {
      await api.me.confirmEmailVerification(value)
      await reloadAccount()
      toast.success(t({ en: "Email verified", km: "បានផ្ទៀងផ្ទាត់អ៊ីមែល" }))
      setStep("idle")
    } catch (e) {
      setError(errorMessage(e, locale))
      setCode("")
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsCard
      title={{ en: "Verify your email", km: "ផ្ទៀងផ្ទាត់អ៊ីមែល" }}
      description={{
        en: "A verified email helps you get back into your account.",
        km: "អ៊ីមែលដែលបានផ្ទៀងផ្ទាត់ជួយអ្នកចូលគណនីវិញ។",
      }}
    >
      {step === "idle" ? (
        <div className="flex flex-wrap items-center gap-3" lang={locale}>
          <span className="min-w-0 flex-1 truncate text-body-m text-muted-foreground">{account.email}</span>
          <Button className="press" disabled={busy} onClick={() => void send()}>
            {busy && <Loader2 className="animate-spin" />} {t({ en: "Send code", km: "ផ្ញើលេខកូដ" })}
          </Button>
        </div>
      ) : (
        <div className="flex animate-fade-in flex-col gap-3" lang={locale}>
          <p className="text-body-s text-muted-foreground">
            {t({ en: "Enter the 6-digit code we emailed you.", km: "បញ្ចូលលេខកូដ ៦ ខ្ទង់ដែលយើងបានផ្ញើទៅអ៊ីមែល។" })}
          </p>
          <CodeInput value={code} onChange={setCode} error={!!error} onComplete={(v) => void confirm(v)} />
          <div className="flex flex-wrap gap-2">
            <Button className="press" disabled={busy || code.length !== 6} onClick={() => void confirm()}>
              {busy && <Loader2 className="animate-spin" />} {t({ en: "Verify", km: "ផ្ទៀងផ្ទាត់" })}
            </Button>
            <Button
              variant="ghost"
              className="press"
              disabled={busy}
              onClick={() => {
                if (Date.now() < resendAt) {
                  toast(t({ en: "Wait a moment before asking again", km: "សូមរង់ចាំបន្តិច" }))
                  return
                }
                void send()
              }}
            >
              {t({ en: "Send a new code", km: "ផ្ញើលេខកូដថ្មី" })}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-caption text-danger" lang={locale}>
          {error}
        </p>
      )}
    </SettingsCard>
  )
}
