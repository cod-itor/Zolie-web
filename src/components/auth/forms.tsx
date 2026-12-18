"use client"

/**
 * Sign-in / sign-up forms on the real ZolieAPI + Firebase flows.
 *
 * Log in (email or username + password): POST /auth/password-login → customToken → signInWithCustomToken
 * Email code:  POST /auth/email-codes {purpose:"login"} → POST /auth/email-codes/login → customToken
 * Google:      Firebase signInWithPopup
 * Sign up:     Firebase createUserWithEmailAndPassword → /signup/profile: POST /me/sync
 *              → /signup/verify (optional): POST /me/email-verification + /confirm → /signup/interests: PUT /me/interests
 * Forgot:      POST /auth/email-codes {purpose:"reset_password"} → POST /auth/password-reset (204, revokes all sessions)
 *              → signs in again with the new password
 * After any sign-in the SessionProvider loads GET /me (PROFILE_REQUIRED → finish profile, suspended → notice).
 */
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Camera,
  Check,
  Clock,
  Loader2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  User,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"
import { ApiError, errorMessage, hasCode } from "@/lib/api/errors"
import { useApi } from "@/lib/api/hooks"
import { uploadMedia } from "@/lib/api/upload"
import { authClient } from "@/lib/auth/auth-client"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import type { EmailCodeSentResponse } from "@/types/api"

import a from "./auth.module.css"
import {
  CodeInput,
  GoogleMark,
  OrDivider,
  PasswordField,
  StrengthMeter,
  SubmitButton,
  TextField,
  passwordStrength,
} from "./fields"
import {
  formatClock,
  isValidEmail,
  isValidUsername,
  maskEmail,
  normalizeUsername,
  parseIdentifier,
  signInWithToken,
  useCountdown,
  useNextPath,
  useSignedInRedirect,
} from "./use-auth-flow"
import { hasSuggestedFollows } from "./suggested-follows"

export function Heading({ title, sub }: { title: string; km?: string; sub: string }) {
  const { locale } = useLocale()
  return (
    <div className="mb-6 [@media(max-height:700px)]:mb-4">
      <h1
        lang={locale}
        className={cn(
          locale === "km"
            ? "font-khmer text-[28px] leading-[1.6] font-bold sm:text-[32px]"
            : "text-[34px] leading-[42px] font-extrabold tracking-[-0.02em] sm:text-[40px] sm:leading-[48px]",
        )}
      >
        {title}
      </h1>
      {/* (no second-language subtitle: the language switch decides — the `km` prop is kept for call sites) */}
      <p lang={locale} className="mt-2 text-body-m text-muted-foreground">
        {sub}
      </p>
    </div>
  )
}

/** Localized error line (role=alert). */
export function FormError({ error, className }: { error: unknown; className?: string }) {
  const { locale } = useLocale()
  if (!error) return null
  return (
    <p
      role="alert"
      lang={locale}
      className={cn("animate-fade-in rounded-[14px] bg-danger-soft px-3.5 py-2.5 text-body-s text-danger", className)}
    >
      {errorMessage(error, locale)}
    </p>
  )
}

function IconBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-5 flex size-14 animate-pop items-center justify-center rounded-[16px] bg-brand-soft text-brand-text">
      {children}
    </span>
  )
}

/* ─────────────── Google ─────────────── */
export function GoogleButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false)
  const { locale } = useLocale()
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full press"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          // The session then loads /me: new Google users land on /signup/profile, others go to `next`
          await authClient().signInWithGoogle()
        } catch (e) {
          toast.error(errorMessage(e, locale))
        } finally {
          setBusy(false)
        }
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <GoogleMark />} {label}
    </Button>
  )
}

/* ─────────────── Log in ─────────────── */
export function LoginForm() {
  const { t } = useLocale()
  const next = useNextPath()
  const [busy, setBusy] = useState(false)
  useSignedInRedirect(next, busy)
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [fieldErr, setFieldErr] = useState<{ identifier?: string; password?: string }>({})
  const router = useRouter()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    let id: string
    try {
      id = parseIdentifier(identifier).value
    } catch (err) {
      setFieldErr({ identifier: (err as ApiError).message })
      return
    }
    if (!password) {
      setFieldErr({ password: t({ en: "Enter your password", km: "បញ្ចូលពាក្យសម្ងាត់" }) })
      return
    }
    setBusy(true)
    try {
      const { customToken } = await api.auth.passwordLogin(id, password)
      await signInWithToken(customToken, remember)
      router.replace(next)
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return (
    <>
      <Heading
        title={t({ en: "Welcome back", km: "សូមស្វាគមន៍ការត្រឡប់មកវិញ" })}
        km="សូមស្វាគមន៍ការត្រឡប់មកវិញ"
        sub={t({ en: "Log in with your email or username.", km: "ចូលដោយអ៊ីមែល ឬឈ្មោះអ្នកប្រើ។" })}
      />
      <form method="post" noValidate className="flex flex-col gap-5" onSubmit={submit}>
        <TextField
          label={t({ en: "Email or username", km: "អ៊ីមែល ឬឈ្មោះអ្នកប្រើ" })}
          icon={User}
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          placeholder="you@email.com"
          value={identifier}
          error={fieldErr.identifier}
          onChange={(e) => (setIdentifier(e.target.value), setFieldErr({}), setError(null))}
        />
        <PasswordField
          label={t({ en: "Password", km: "ពាក្យសម្ងាត់" })}
          icon={Lock}
          name="password"
          autoComplete="current-password"
          placeholder={t({ en: "Your password", km: "ពាក្យសម្ងាត់របស់អ្នក" })}
          value={password}
          error={fieldErr.password}
          onChange={(e) => (setPassword(e.target.value), setFieldErr({}), setError(null))}
        />
        <FormError error={error} className="-mt-1" />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 text-body-m text-muted-foreground">
            <Checkbox checked={remember} onCheckedChange={(c) => setRemember(c === true)} />
            {t({ en: "Keep me logged in", km: "រក្សាការចូល" })}
          </label>
          <Link href="/forgot-password" className="rounded-sm text-label-m text-brand-text hover:underline">
            {t({ en: "Forgot password?", km: "ភ្លេចពាក្យសម្ងាត់?" })}
          </Link>
        </div>
        <SubmitButton size="lg" className="press" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? t({ en: "Logging in…", km: "កំពុងចូល…" }) : t({ en: "Log in", km: "ចូល" })}
        </SubmitButton>
      </form>
      <div className="mt-5 flex flex-col gap-3">
        <OrDivider />
        <GoogleButton label={t({ en: "Continue with Google", km: "បន្តជាមួយ Google" })} />
        <Button variant="secondary" size="lg" className="press" asChild>
          <Link href={`/login/code${next !== "/home" ? `?next=${encodeURIComponent(next)}` : ""}`}>
            <Mail /> {t({ en: "Log in with email code", km: "ចូលដោយលេខកូដអ៊ីមែល" })}
          </Link>
        </Button>
      </div>
      <p className="mt-5 text-center text-body-m text-muted-foreground">
        {t({ en: "New to Zolie?", km: "ថ្មីនៅ Zolie?" })}{" "}
        <Link href="/signup" className="font-semibold text-brand-text hover:underline">
          {t({ en: "Create an account", km: "បង្កើតគណនី" })}
        </Link>
      </p>
      <p className="mt-2 text-center">
        <Link href="/guest" className="inline-flex min-h-6 items-center text-label-m text-foreground hover:underline">
          {t({ en: "Just looking? Browse as a guest", km: "គ្រាន់តែមើល? មើលជាភ្ញៀវ" })}
        </Link>
      </p>
    </>
  )
}

/* ─────────────── 6-digit code step (login, reset, verify) ─────────────── */
export function CodeStep({
  email,
  sent,
  onSubmit,
  onResend,
  onBack,
  submitLabel,
  alt,
  extra,
}: {
  /** Shown masked in the copy; may be a username */
  email: string
  sent: EmailCodeSentResponse
  /** Throws ApiError on a wrong / expired code */
  onSubmit: (code: string) => Promise<void>
  onResend: () => Promise<EmailCodeSentResponse>
  onBack?: () => void
  submitLabel?: string
  alt?: React.ReactNode
  /** Extra fields rendered under the code (e.g. new password) */
  extra?: React.ReactNode
}) {
  const { t } = useLocale()
  const [code, setCode] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  // visual only: the code boxes turn green with a check once the code is accepted
  const [accepted, setAccepted] = useState(false)
  const [left, setLeft] = useCountdown(sent.resendAfterSeconds)
  const minutes = Math.max(1, Math.round(sent.expiresInSeconds / 60))
  const target = maskEmail(email)

  async function verify(value = code) {
    if (value.length < 6 || busy) return
    setBusy(true)
    setError(null)
    try {
      await onSubmit(value)
      setAccepted(true)
    } catch (e) {
      setError(e)
      if (hasCode(e, "CODE_EXPIRED", "TOO_MANY_ATTEMPTS")) setCode("")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t({ en: "Back", km: "ថយក្រោយ" })}
          className="mb-6 flex size-10 press items-center justify-center rounded-full bg-subtle outline-none hover:bg-pressed focus-visible:shadow-focus"
        >
          <ArrowLeft className="size-5" />
        </button>
      )}
      <IconBadge>
        <Mail className="size-6" />
      </IconBadge>
      <Heading
        title={t({ en: "Check your email", km: "ពិនិត្យអ៊ីមែលរបស់អ្នក" })}
        sub={
          email.includes("@")
            ? t({
                en: `Enter the 6-digit code we sent to ${target}. It expires in ${minutes} minutes.`,
                km: `បញ្ចូលលេខកូដ ៦ ខ្ទង់ ដែលយើងបានផ្ញើទៅ ${target}។ វានឹងផុតកំណត់ក្នុង ${minutes} នាទី។`,
              })
            : t({
                en: `If @${email} has an account, we sent a 6-digit code to its email address. It expires in ${minutes} minutes.`,
                km: `បើ @${email} មានគណនី យើងបានផ្ញើលេខកូដ ៦ ខ្ទង់ ទៅអ៊ីមែលរបស់វា។ វានឹងផុតកំណត់ក្នុង ${minutes} នាទី។`,
              })
        }
      />
      <form
        method="post"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void verify()
        }}
      >
        <CodeInput
          value={code}
          error={!!error}
          success={accepted && !error}
          onChange={(v) => {
            setCode(v)
            setError(null)
            setAccepted(false)
          }}
          onComplete={(v) => (extra ? undefined : void verify(v))}
        />
        <FormError error={error} />
        <p className="flex items-center gap-2 text-body-s text-muted-foreground" aria-live="polite">
          <Clock className="size-4" />
          {left > 0 ? (
            <>
              {t({ en: "Resend code in", km: "ផ្ញើលេខកូដម្តងទៀតក្នុង" })}{" "}
              <strong className="text-foreground tabular-nums">{formatClock(left)}</strong>
            </>
          ) : (
            <button
              type="button"
              className="font-semibold text-brand-text hover:underline"
              onClick={async () => {
                setError(null)
                try {
                  const again = await onResend()
                  setLeft(again.resendAfterSeconds)
                  setCode("")
                  toast.success(t({ en: "New code sent", km: "បានផ្ញើលេខកូដថ្មី" }))
                } catch (e) {
                  setError(e)
                  if (e instanceof ApiError && e.retryAfter) setLeft(e.retryAfter)
                }
              }}
            >
              {t({ en: "Send a new code", km: "ផ្ញើលេខកូដថ្មី" })}
            </button>
          )}
        </p>
        {extra}
        <SubmitButton size="lg" className="press" disabled={code.length < 6 || busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? t({ en: "Checking…", km: "កំពុងពិនិត្យ…" }) : (submitLabel ?? t({ en: "Verify", km: "ផ្ទៀងផ្ទាត់" }))}
        </SubmitButton>
      </form>
      {alt && <div className="mt-4 text-center">{alt}</div>}
    </>
  )
}

/** Identifier form used by email-code login and forgot-password */
function IdentifierStep({
  icon,
  title,
  sub,
  button,
  onSent,
  purpose,
  footer,
}: {
  icon: React.ReactNode
  title: string
  sub: string
  button: string
  purpose: "login" | "reset_password"
  onSent: (identifier: string, sent: EmailCodeSentResponse) => void
  footer: React.ReactNode
}) {
  const { t } = useLocale()
  const [value, setValue] = useState("")
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <IconBadge>{icon}</IconBadge>
      <Heading title={title} sub={sub} />
      <form
        method="post"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setError(null)
          setBusy(true)
          try {
            const id = parseIdentifier(value).value
            const sent = await api.auth.sendEmailCode(id, purpose)
            onSent(id, sent)
          } catch (err) {
            setError(err)
          } finally {
            setBusy(false)
          }
        }}
      >
        <TextField
          label={t({ en: "Email or username", km: "អ៊ីមែល ឬឈ្មោះអ្នកប្រើ" })}
          name="identifier"
          icon={Mail}
          autoComplete="username"
          autoCapitalize="none"
          placeholder="you@email.com"
          value={value}
          onChange={(e) => (setValue(e.target.value), setError(null))}
        />
        <FormError error={error} />
        <SubmitButton size="lg" className="press" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null} {button} {!busy && <ArrowRight />}
        </SubmitButton>
      </form>
      <p className="mt-5 text-center">{footer}</p>
    </>
  )
}

/* ─────────────── Email code (passwordless) ─────────────── */
export function EmailCodeLogin() {
  const { t } = useLocale()
  const next = useNextPath()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  useSignedInRedirect(next, busy)
  const [ticket, setTicket] = useState<{ id: string; sent: EmailCodeSentResponse } | null>(null)
  const back = (
    <Link href="/login" className="inline-flex min-h-6 items-center text-label-m text-foreground hover:underline">
      {t({ en: "Use password instead", km: "ប្រើពាក្យសម្ងាត់ជំនួសវិញ" })}
    </Link>
  )
  if (ticket)
    return (
      <div key="code" className="animate-enter">
        <CodeStep
          email={ticket.id}
          sent={ticket.sent}
          onBack={() => setTicket(null)}
          onResend={() => api.auth.sendEmailCode(ticket.id, "login")}
          onSubmit={async (code) => {
            setBusy(true)
            try {
              const { customToken } = await api.auth.emailCodeLogin(ticket.id, code)
              await signInWithToken(customToken)
              router.replace(next)
            } catch (e) {
              setBusy(false)
              throw e
            }
          }}
          alt={back}
        />
      </div>
    )
  return (
    <div key="id" className="animate-enter">
      <IdentifierStep
        icon={<Mail className="size-6" />}
        title={t({ en: "Log in with a code", km: "ចូលដោយលេខកូដ" })}
        sub={t({
          en: "No password needed. We’ll email you a 6-digit code.",
          km: "មិនចាំបាច់មានពាក្យសម្ងាត់។ យើងនឹងផ្ញើលេខកូដ ៦ ខ្ទង់ទៅអ៊ីមែលរបស់អ្នក។",
        })}
        button={t({ en: "Send code", km: "ផ្ញើលេខកូដ" })}
        purpose="login"
        onSent={(id, sent) => setTicket({ id, sent })}
        footer={back}
      />
    </div>
  )
}

/* ─────────────── Sign up · step 1: account ─────────────── */
export function SignupForm() {
  const { t } = useLocale()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  useSignedInRedirect("/home", busy)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({})
  const [error, setError] = useState<unknown>(null)

  return (
    <>
      <Heading
        title={t({ en: "Create your account", km: "បង្កើតគណនីរបស់អ្នក" })}
        km="បង្កើតគណនីរបស់អ្នក"
        sub={t({ en: "It’s free. Takes about a minute.", km: "ឥតគិតថ្លៃ។ ប្រហែលមួយនាទី។" })}
      />
      <GoogleButton label={t({ en: "Sign up with Google", km: "ចុះឈ្មោះជាមួយ Google" })} />
      <div className="my-5">
        <OrDivider label={t({ en: "or with email", km: "ឬជាមួយអ៊ីមែល" })} />
      </div>
      <form
        method="post"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault()
          setError(null)
          const errs: typeof fieldErr = {}
          if (!isValidEmail(email)) errs.email = t({ en: "Enter a valid email address", km: "បញ្ចូលអ៊ីមែលត្រឹមត្រូវ" })
          if (password.length < 8) errs.password = t({ en: "Use at least 8 characters", km: "ប្រើយ៉ាងហោចណាស់ ៨ តួអក្សរ" })
          else if (passwordStrength(password) < 2)
            errs.password = t({ en: "Add a number or mix upper and lower case", km: "បន្ថែមលេខ ឬអក្សរធំ និងតូច" })
          setFieldErr(errs)
          if (Object.keys(errs).length) return
          setBusy(true)
          try {
            await authClient().signUpWithEmail(email.trim().toLowerCase(), password)
            try {
              sessionStorage.setItem("zolie-signup", JSON.stringify({ email: email.trim().toLowerCase() }))
            } catch {}
            router.push("/signup/profile")
          } catch (err) {
            setError(err)
            setBusy(false)
          }
        }}
      >
        <TextField
          label={t({ en: "Email", km: "អ៊ីមែល" })}
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          error={fieldErr.email}
          onChange={(e) => (setEmail(e.target.value), setFieldErr({}), setError(null))}
        />
        <PasswordField
          label={t({ en: "Password", km: "ពាក្យសម្ងាត់" })}
          name="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={t({ en: "At least 8 characters", km: "យ៉ាងហោចណាស់ ៨ តួអក្សរ" })}
          value={password}
          error={fieldErr.password}
          onChange={(e) => (setPassword(e.target.value), setFieldErr({}), setError(null))}
        />
        <StrengthMeter value={password} />
        <FormError error={error} />
        {hasCode(error, "EMAIL_TAKEN") && (
          <p className="-mt-2 text-body-s">
            <Link href="/login" className="font-semibold text-brand-text hover:underline">
              {t({ en: "Log in instead", km: "ចូលជំនួសវិញ" })}
            </Link>
          </p>
        )}
        <SubmitButton size="lg" className="press" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {t({ en: "Create account", km: "បង្កើតគណនី" })}
        </SubmitButton>
        {/* One agreement only: the explicit Terms checkbox on the profile step (every path, Google included,
            passes through it and it's what the API records as termsAccepted). */}
        <p className="text-center text-caption text-faint">
          {t({ en: "You must be 13 or older.", km: "អ្នកត្រូវមានអាយុ ១៣ ឆ្នាំឡើងទៅ។" })}
        </p>
      </form>
      <p className="mt-4 text-center text-body-m text-muted-foreground">
        {t({ en: "Already have an account?", km: "មានគណនីរួចហើយ?" })}{" "}
        <Link href="/login" className="font-semibold text-brand-text hover:underline">
          {t({ en: "Log in", km: "ចូល" })}
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Sign up · step 2: profile (POST /me/sync) ─────────────── */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

function ageOn(y: number, m: number, d: number, now = new Date()) {
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--
  return age
}

type Availability = "idle" | "checking" | "available" | "taken" | "invalid"

function useUsernameAvailability(username: string): Availability {
  const u = normalizeUsername(username)
  const valid = isValidUsername(u)
  const [debounced, setDebounced] = useState(u)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(u), 350)
    return () => clearTimeout(id)
  }, [u])
  const { data, isLoading } = useApi(valid && debounced === u ? ["username-availability", u] : null, () =>
    api.auth.usernameAvailability(u),
  )
  if (!u) return "idle"
  if (!valid) return "invalid"
  if (debounced !== u || isLoading || !data) return "checking"
  return data.available ? "available" : "taken"
}

export function ProfileForm({
  onPreview,
}: {
  onPreview?: (p: { username: string; displayName: string; avatar?: string }) => void
}) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const session = useSession()
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const suggested =
    (session.account?.email ?? "")
      .split("@")[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9._]/g, "") ?? ""
  const [username, setUsername] = useState(suggested.slice(0, 30))
  const [displayName, setDisplayName] = useState(session.account?.displayName ?? "")
  const [dob, setDob] = useState({ day: "", month: "", year: "" })
  const [agree, setAgree] = useState(false)
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({})
  const [error, setError] = useState<unknown>(null)
  const availability = useUsernameAvailability(username)
  const fileRef = useRef<HTMLInputElement>(null)

  // Guard: only for a Firebase account without a Zolie profile
  useEffect(() => {
    if (submitting.current) return
    if (session.status === "signed-out") router.replace("/signup")
    else if (session.status === "ready") router.replace("/home")
  }, [session.status, router])

  useEffect(() => onPreview?.({ username, displayName, avatar: photo?.url }), [username, displayName, photo, onPreview])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const errs: Record<string, string> = {}
    const u = normalizeUsername(username)
    if (!isValidUsername(u))
      errs.username = t({
        en: "3–30 lowercase letters, numbers, dots or underscores",
        km: "អក្សរតូច លេខ ចុច ឬ _ ចំនួន ៣–៣០",
      })
    else if (availability === "taken")
      errs.username = t({ en: "That username is taken — try adding a number or a dot", km: "ឈ្មោះនេះមានគេប្រើហើយ" })
    if (!displayName.trim() || displayName.trim().length > 50)
      errs.displayName = t({ en: "Add a name people know you by (up to 50)", km: "បញ្ចូលឈ្មោះដែលគេស្គាល់អ្នក" })
    const y = Number(dob.year)
    const m = MONTHS.indexOf(dob.month) + 1
    const d = Number(dob.day)
    if (!y || !m || !d || new Date(y, m - 1, d).getDate() !== d)
      errs.dob = t({ en: "Pick your date of birth", km: "ជ្រើសរើសថ្ងៃខែឆ្នាំកំណើត" })
    else if (ageOn(y, m, d) < 13)
      errs.dob = t({ en: "You must be at least 13 to join Zolie.", km: "អ្នកត្រូវមានអាយុយ៉ាងហោចណាស់ ១៣ ឆ្នាំ។" })
    if (!agree) errs.agree = t({ en: "Please agree to continue", km: "សូមយល់ព្រមដើម្បីបន្ត" })
    setFieldErr(errs)
    if (Object.keys(errs).length) return

    submitting.current = true
    setBusy(true)
    try {
      const me = await api.me.sync({
        username: u,
        displayName: displayName.trim(),
        dateOfBirth: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        termsAccepted: true,
      })
      session.setMe(me)
      // New accounts start with the server's default language; keep the one they signed up in
      if (me.settings?.locale !== locale) {
        void api.me
          .updateSettings({ locale })
          .then((settings) => session.setMe({ ...me, settings }))
          .catch(() => {})
      }
      if (photo) {
        // Best effort: the profile exists now, so the avatar can be uploaded and attached
        try {
          const up = await uploadMedia(photo.file, "avatar")
          session.setMe(await api.me.update({ avatarMediaId: up.mediaId }))
        } catch (err) {
          toast.error(t({ en: "Your photo didn’t upload — add it later in Settings.", km: "រូបថតមិនបានផ្ទុកឡើង" }), {
            description: errorMessage(err, locale),
          })
        }
      }
      const acc = session.account
      const needsVerify = !!acc?.email && !acc.emailVerified && acc.providers.includes("password")
      router.replace(needsVerify ? "/signup/verify" : "/signup/interests")
    } catch (err) {
      submitting.current = false
      setBusy(false)
      if (hasCode(err, "USERNAME_TAKEN")) setFieldErr({ username: errorMessage(err, locale) })
      else if (hasCode(err, "UNDER_13")) setFieldErr({ dob: errorMessage(err, locale) })
      else setError(err)
    }
  }

  const usernameHint =
    availability === "available"
      ? t({ en: `zolie.app/${normalizeUsername(username)} is available`, km: "ឈ្មោះនេះអាចប្រើបាន" })
      : undefined

  return (
    <>
      <Heading
        title={t({ en: "Finish your profile", km: "បំពេញប្រវត្តិរូបរបស់អ្នក" })}
        sub={t({ en: "This is how people find you on Zolie.", km: "នេះជារបៀបដែលគេរកឃើញអ្នកនៅ Zolie។" })}
      />
      <form method="post" noValidate className="flex flex-col gap-5" onSubmit={submit}>
        <div className="flex items-center gap-4">
          <span className="relative">
            <UserAvatar src={photo?.url ?? null} alt={t({ en: "Your photo", km: "រូបថតរបស់អ្នក" })} size={64} />
            <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
              <Camera className="size-3.5" />
            </span>
          </span>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (f.size > 10 * 1024 * 1024) {
                toast.error(t({ en: "Pick a photo under 10 MB", km: "ជ្រើសរូបថតតូចជាង 10 MB" }))
                return
              }
              setPhoto({ file: f, url: URL.createObjectURL(f) })
            }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="press"
            onClick={() => fileRef.current?.click()}
          >
            {photo ? t({ en: "Change photo", km: "ប្តូររូបថត" }) : t({ en: "Add photo", km: "បន្ថែមរូបថត" })}
          </Button>
          {photo && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t({ en: "Remove photo", km: "ដករូបថតចេញ" })}
              onClick={() => setPhoto(null)}
            >
              <X />
            </Button>
          )}
        </div>
        <TextField
          label={t({ en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}
          name="username"
          icon={AtSign}
          autoComplete="username"
          autoCapitalize="none"
          value={username}
          error={
            fieldErr.username ||
            (availability === "taken"
              ? t({ en: "That username is taken — try adding a number or a dot", km: "ឈ្មោះនេះមានគេប្រើហើយ" })
              : availability === "invalid"
                ? t({
                    en: "3–30 lowercase letters, numbers, dots or underscores",
                    km: "អក្សរតូច លេខ ចុច ឬ _ ចំនួន ៣–៣០",
                  })
                : undefined)
          }
          success={usernameHint}
          onChange={(e) => (setUsername(e.target.value), setFieldErr((f) => ({ ...f, username: "" })))}
        />
        <TextField
          label={t({ en: "Display name", km: "ឈ្មោះបង្ហាញ" })}
          name="displayName"
          autoComplete="name"
          value={displayName}
          error={fieldErr.displayName}
          onChange={(e) => (setDisplayName(e.target.value), setFieldErr((f) => ({ ...f, displayName: "" })))}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-label-m">{t({ en: "Date of birth", km: "ថ្ងៃខែឆ្នាំកំណើត" })}</legend>
          <div className="grid grid-cols-[1fr_1.4fr_1.2fr] gap-2">
            <SelectBox
              label={t({ en: "Day", km: "ថ្ងៃ" })}
              value={dob.day}
              onChange={(v) => setDob((p) => ({ ...p, day: v }))}
              options={Array.from({ length: 31 }, (_, i) => String(i + 1))}
            />
            <SelectBox
              label={t({ en: "Month", km: "ខែ" })}
              value={dob.month}
              onChange={(v) => setDob((p) => ({ ...p, month: v }))}
              options={MONTHS}
            />
            <SelectBox
              label={t({ en: "Year", km: "ឆ្នាំ" })}
              value={dob.year}
              onChange={(v) => setDob((p) => ({ ...p, year: v }))}
              options={Array.from({ length: 100 }, (_, i) => String(new Date().getFullYear() - i))}
            />
          </div>
          {fieldErr.dob ? (
            <p role="alert" className="text-caption text-danger">
              {fieldErr.dob}
            </p>
          ) : (
            <p className="text-caption text-faint">
              {t({
                en: "Not shown on your profile. Under 18? Your account starts private and Sneh stays off.",
                km: "មិនបង្ហាញលើប្រវត្តិរូបទេ។ អាយុក្រោម ១៨? គណនីចាប់ផ្តើមជាឯកជន ហើយស្នេហ៍បិទ។",
              })}
            </p>
          )}
        </fieldset>
        <label className="flex items-start gap-2.5 text-body-m text-muted-foreground">
          <Checkbox
            className="mt-0.5"
            checked={agree}
            onCheckedChange={(c) => (setAgree(c === true), setFieldErr((f) => ({ ...f, agree: "" })))}
            aria-invalid={!!fieldErr.agree}
          />
          <span>
            {t({ en: "I agree to the", km: "ខ្ញុំយល់ព្រមនឹង" })}{" "}
            <Link href="/settings/help" className="text-brand-text hover:underline">
              {t({ en: "Terms of Service", km: "លក្ខខណ្ឌសេវាកម្ម" })}
            </Link>{" "}
            &{" "}
            <Link href="/settings/help" className="text-brand-text hover:underline">
              {t({ en: "Privacy Policy", km: "គោលការណ៍ឯកជនភាព" })}
            </Link>
          </span>
        </label>
        {fieldErr.agree && (
          <p role="alert" className="-mt-3 text-caption text-danger">
            {fieldErr.agree}
          </p>
        )}
        <FormError error={error} />
        <SubmitButton size="lg" className="press" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {t({ en: "Continue", km: "បន្ត" })}
        </SubmitButton>
        <button
          type="button"
          className="inline-flex min-h-6 items-center justify-center text-label-m text-muted-foreground hover:text-foreground hover:underline"
          onClick={() => void session.signOut()}
        >
          {t({ en: "Not you? Log out", km: "មិនមែនអ្នក? ចាកចេញ" })}
        </button>
      </form>
    </>
  )
}

function SelectBox({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-12 w-full rounded-md border-line bg-subtle px-3.5 text-body-l">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/* ─────────────── Sign up · step 3: verify email (optional) ─────────────── */
export function VerifyEmail() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const session = useSession()
  const [sent, setSent] = useState<EmailCodeSentResponse | null>(null)
  const [error, setError] = useState<unknown>(null)
  const started = useRef(false)
  const email = session.account?.email ?? ""

  const sentKey = `zolie-verify-sent:${session.account?.uid ?? ""}`
  const remember = (r: EmailCodeSentResponse) => {
    try {
      sessionStorage.setItem(sentKey, JSON.stringify({ ...r, at: Date.now() }))
    } catch {}
    return r
  }
  const send = () => {
    api.me
      .sendEmailVerification()
      .then((r) => setSent(remember(r)))
      .catch(async (e) => {
        // RULE_VIOLATION = already verified
        if (hasCode(e, "RULE_VIOLATION")) {
          await session.reloadAccount().catch(() => {})
          router.replace("/signup/interests")
        } else if (hasCode(e, "RATE_LIMITED")) {
          // A code was sent very recently: show the code step with the wait time instead of an error
          setSent({ expiresInSeconds: 600, resendAfterSeconds: (e as ApiError).retryAfter ?? 60 })
        } else setError(e)
      })
  }

  useEffect(() => {
    if (session.status === "signed-out") router.replace("/signup")
    if (session.status !== "ready" || started.current) return
    started.current = true
    if (session.account?.emailVerified) {
      router.replace("/signup/interests")
      return
    }
    // Reloading this page must not send another code while the last one is still valid
    try {
      const prev = JSON.parse(sessionStorage.getItem(sentKey) ?? "null") as
        (EmailCodeSentResponse & { at: number }) | null
      const elapsed = prev ? Math.floor((Date.now() - prev.at) / 1000) : Infinity
      if (prev && elapsed < prev.expiresInSeconds) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSent({
          expiresInSeconds: prev.expiresInSeconds - elapsed,
          resendAfterSeconds: Math.max(0, prev.resendAfterSeconds - elapsed),
        })
        return
      }
    } catch {}
    send()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.status, session.account?.emailVerified, router])

  const later = (
    <Link
      href="/signup/interests"
      className="inline-flex min-h-6 items-center text-label-m text-foreground hover:underline"
    >
      {t({ en: "Do this later", km: "ធ្វើពេលក្រោយ" })}
    </Link>
  )

  if (!sent)
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center" aria-busy={!error}>
        {error ? (
          <>
            <p role="alert" lang={locale} className="animate-fade-in text-body-m text-danger">
              {errorMessage(error, locale)}
            </p>
            <Button
              variant="outline"
              className="press"
              onClick={() => {
                setError(null)
                send()
              }}
            >
              {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
            </Button>
            {later}
          </>
        ) : (
          <Loader2 className="size-6 animate-spin text-faint" />
        )}
      </div>
    )

  return (
    <CodeStep
      email={email}
      sent={sent}
      onResend={() => api.me.sendEmailVerification().then(remember)}
      onSubmit={async (code) => {
        await api.me.confirmEmailVerification(code)
        await session.reloadAccount().catch(() => {})
        toast.success(t({ en: "Email verified", km: "បានផ្ទៀងផ្ទាត់អ៊ីមែល" }))
        router.replace("/signup/interests")
      }}
      alt={later}
    />
  )
}

/* ─────────────── Sign up · step 4: interests ─────────────── */
/** An emoji per interest for faster scanning (matched on the English name; unknown ones get a sparkle). */
const INTEREST_EMOJI: [RegExp, string][] = [
  [/football|soccer/i, "⚽"],
  [/fitness|gym|workout/i, "💪"],
  [/sport/i, "🏅"],
  [/music|concert/i, "🎵"],
  [/k-?pop|sing/i, "🎤"],
  [/danc/i, "💃"],
  [/travel|trip/i, "✈️"],
  [/coffee|tea/i, "☕"],
  [/cook|recipe/i, "🍳"],
  [/food|eat/i, "🍜"],
  [/movie|film|cinema/i, "🎬"],
  [/photo|camera/i, "📷"],
  [/read|book/i, "📚"],
  [/gam/i, "🎮"],
  [/festival|party|event/i, "🎉"],
  [/\bart|draw|paint|design/i, "🎨"],
  [/tech|code|program/i, "💻"],
  [/fashion|style/i, "👗"],
  [/beauty|makeup/i, "💄"],
  [/nature|outdoor|hik/i, "🌿"],
  [/beach|sea|island/i, "🏖️"],
  [/pet|dog|cat/i, "🐾"],
  [/\bcars?\b|motor|bike/i, "🏍️"],
  [/business|money|startup/i, "💼"],
  [/educat|learn|study/i, "🎓"],
  [/health|wellness/i, "🩺"],
  [/comedy|meme|funny/i, "😂"],
  [/anime|manga/i, "🎌"],
  [/temple|culture|history/i, "🛕"],
  [/volunteer|charity/i, "🤝"],
  [/family|parent/i, "👨‍👩‍👧"],
]
function interestEmoji(name: string) {
  return INTEREST_EMOJI.find(([re]) => re.test(name))?.[1] ?? "✨"
}

export function InterestsForm({ onChange }: { onChange?: (picked: string[]) => void }) {
  const { t, locale } = useLocale()
  const router = useRouter()
  const { status } = useSession()
  const all = useApi(["interests"], () => api.interests.all(), { errorRetryCount: 1, errorRetryInterval: 1500 })
  const mine = useApi(status === "ready" ? ["my-interests"] : null, () => api.me.interests())
  const [picked, setPicked] = useState<number[] | null>(null)
  const chosen = picked ?? mine.data?.map((i) => i.id) ?? []
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    if (status === "signed-out") router.replace("/signup")
    else if (status === "needs-profile") router.replace("/signup/profile")
  }, [status, router])

  useEffect(() => {
    const names = (all.data ?? []).filter((i) => chosen.includes(i.id)).map((i) => i.nameEn)
    onChange?.(names)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen.join(","), all.data, onChange])

  const toggle = (id: number) => setPicked(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])
  const enough = chosen.length >= 3
  // visual only: show the first 12 (plus anything already picked) until "More" is pressed
  const [showAll, setShowAll] = useState(false)
  const list = all.data ?? []
  const shown = showAll ? list : list.filter((o, i) => i < 12 || chosen.includes(o.id))

  return (
    <>
      <Heading
        title={t({ en: "What are you into?", km: "តើអ្នកចូលចិត្តអ្វី?" })}
        km="ជ្រើសរើសចំណាប់អារម្មណ៍យ៉ាងហោចណាស់ ៣"
        sub={t({
          en: "Pick at least 3. We use these to fill your feed and suggest events.",
          km: "ជ្រើសយ៉ាងហោចណាស់ ៣។ យើងប្រើវាដើម្បីបំពេញព័ត៌មាន និងណែនាំព្រឹត្តិការណ៍។",
        })}
      />
      {all.isLoading ? (
        <div className="flex flex-wrap gap-2" aria-busy="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="shimmer h-10 rounded-full bg-muted" style={{ width: 80 + ((i * 37) % 60) }} />
          ))}
        </div>
      ) : all.error ? (
        <div className="flex flex-col items-start gap-3">
          <FormError error={all.error} className="w-full" />
          <Button type="button" variant="outline" className="press" onClick={() => void all.mutate()}>
            <RefreshCw /> {t({ en: "Try again", km: "ព្យាយាមម្តងទៀត" })}
          </Button>
        </div>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={t({ en: "Interests", km: "ចំណាប់អារម្មណ៍" })}>
          {shown.map((o, i) => {
            const on = chosen.includes(o.id)
            return (
              <li key={o.id} className="animate-enter stagger" style={{ "--i": i } as React.CSSProperties}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(o.id)}
                  className={cn(
                    "flex h-11 press items-center gap-2 rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                    a.chip,
                    on
                      ? "border-primary/40 bg-brand-soft text-on-soft"
                      : "border-line-default bg-surface text-foreground hover:bg-subtle",
                  )}
                >
                  <span aria-hidden="true" className="text-[16px] leading-none">
                    {interestEmoji(o.nameEn)}
                  </span>
                  <span lang={locale === "km" && o.nameKm ? "km" : undefined}>
                    {locale === "km" && o.nameKm ? o.nameKm : o.nameEn}
                  </span>
                  {on && <Check className="size-4 animate-pop" />}
                </button>
              </li>
            )
          })}
          {!showAll && shown.length < list.length && (
            <li className="animate-enter">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="flex h-11 press items-center gap-1.5 rounded-full border border-dashed border-line-strong px-4 text-label-m text-muted-foreground outline-none hover:bg-subtle hover:text-foreground focus-visible:shadow-focus"
              >
                <Plus className="size-4" />
                {t({ en: `${list.length - shown.length} more`, km: `${list.length - shown.length} ទៀត` })}
              </button>
            </li>
          )}
        </ul>
      )}
      <p
        aria-live="polite"
        className={cn(
          "mt-5 flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-body-s transition-colors duration-standard",
          enough ? "bg-success-soft text-success" : "bg-subtle text-muted-foreground",
        )}
      >
        {/* counter: the number ticks up/down, the ring fills toward 3 */}
        <span
          aria-hidden="true"
          className={cn(
            "relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-label-s tabular-nums",
            enough ? "bg-success text-white" : "bg-surface text-foreground",
          )}
        >
          {enough ? (
            <Check key="ok" className={cn("size-4", a.tick)} strokeWidth={3} />
          ) : (
            <span key={chosen.length} className={a.tick}>
              {chosen.length}
            </span>
          )}
        </span>
        {enough
          ? t({
              en: `${chosen.length} picked — nice. You can change these any time.`,
              km: `បានជ្រើស ${chosen.length} — ល្អណាស់។ អ្នកអាចប្តូរបានគ្រប់ពេល។`,
            })
          : t({ en: `Pick ${3 - chosen.length} more to continue`, km: `ជ្រើសរើស ${3 - chosen.length} ទៀតដើម្បីបន្ត` })}
      </p>
      <FormError error={error} className="mt-3" />
      <Button
        size="lg"
        className="mt-5 w-full press"
        disabled={!enough || busy}
        onClick={async () => {
          setBusy(true)
          setError(null)
          try {
            await api.me.setInterests(chosen)
            // Next: "People to follow" when the server has suggestions for these interests, else straight home
            if (await hasSuggestedFollows()) {
              router.replace("/signup/people")
              return
            }
            // (no toast: Home's Welcome card greets new accounts)
            try {
              sessionStorage.removeItem("zolie-signup")
            } catch {}
            router.replace("/home")
          } catch (e) {
            setError(e)
            setBusy(false)
          }
        }}
      >
        {busy ? <Loader2 className="animate-spin" /> : null}
        {t({ en: "Start exploring", km: "ចាប់ផ្តើមរុករក" })} <ArrowRight />
      </Button>
      <p className="mt-3 text-center">
        <Link href="/home" className="inline-flex min-h-11 items-center text-label-m text-foreground hover:underline">
          {t({ en: "Skip for now", km: "រំលងសិន" })}
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Forgot password ─────────────── */
const RESET_KEY = "zolie-reset"

export function ForgotPasswordForm() {
  const { t } = useLocale()
  const router = useRouter()
  const [ticket, setTicket] = useState<{ id: string; sent: EmailCodeSentResponse } | null>(null)
  const back = (
    <Link href="/login" className="inline-flex min-h-6 items-center text-label-m text-foreground hover:underline">
      {t({ en: "Back to log in", km: "ត្រឡប់ទៅការចូល" })}
    </Link>
  )
  if (ticket)
    return (
      <div key="code" className="animate-enter">
        <CodeStep
          email={ticket.id}
          sent={ticket.sent}
          onBack={() => setTicket(null)}
          onResend={() => api.auth.sendEmailCode(ticket.id, "reset_password")}
          submitLabel={t({ en: "Continue", km: "បន្ត" })}
          onSubmit={async (code) => {
            // The code is checked together with the new password (POST /auth/password-reset)
            try {
              sessionStorage.setItem(RESET_KEY, JSON.stringify({ identifier: ticket.id, code }))
            } catch {}
            router.push("/forgot-password/new")
          }}
          alt={back}
        />
      </div>
    )
  return (
    <div key="id" className="animate-enter">
      <IdentifierStep
        icon={<Lock className="size-6" />}
        title={t({ en: "Forgot your password?", km: "ភ្លេចពាក្យសម្ងាត់?" })}
        sub={t({
          en: "Enter your email or username and we’ll email you a code to reset it.",
          km: "បញ្ចូលអ៊ីមែល ឬឈ្មោះអ្នកប្រើ ហើយយើងនឹងផ្ញើលេខកូដដើម្បីកំណត់ឡើងវិញ។",
        })}
        button={t({ en: "Send reset code", km: "ផ្ញើលេខកូដ" })}
        purpose="reset_password"
        onSent={(id, sent) => setTicket({ id, sent })}
        footer={back}
      />
    </div>
  )
}

export function NewPasswordForm() {
  const { t } = useLocale()
  const router = useRouter()
  const [ticket, setTicket] = useState<{ identifier: string; code: string } | null>(null)
  const [code, setCode] = useState("")
  const [resendLeft, setResendLeft] = useCountdown(0)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [fieldErr, setFieldErr] = useState<{ password?: string; confirm?: string }>({})
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RESET_KEY)
      // Reading the code kept by the previous step (sessionStorage isn't available during SSR)
      if (raw) {
        const tk = JSON.parse(raw) as { identifier: string; code: string }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTicket(tk)
        setCode(tk.code)
      } else router.replace("/forgot-password")
    } catch {
      router.replace("/forgot-password")
    }
  }, [router])

  return (
    <>
      <Heading
        title={t({ en: "Set a new password", km: "កំណត់ពាក្យសម្ងាត់ថ្មី" })}
        sub={t({ en: "Pick something you don’t use anywhere else.", km: "ជ្រើសពាក្យសម្ងាត់ដែលអ្នកមិនប្រើកន្លែងផ្សេង។" })}
      />
      <form
        method="post"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!ticket) return
          const errs: typeof fieldErr = {}
          if (password.length < 8) errs.password = t({ en: "Use at least 8 characters", km: "ប្រើយ៉ាងហោចណាស់ ៨ តួអក្សរ" })
          if (confirm !== password) errs.confirm = t({ en: "Passwords don’t match", km: "ពាក្យសម្ងាត់មិនដូចគ្នា" })
          setFieldErr(errs)
          if (Object.keys(errs).length) return
          setBusy(true)
          setError(null)
          try {
            if (code.length < 6) {
              setError(new ApiError(422, "INVALID_CODE", "Enter the 6-digit code."))
              setBusy(false)
              return
            }
            await api.auth.resetPassword(ticket.identifier, code, password)
            try {
              sessionStorage.removeItem(RESET_KEY)
            } catch {}
            // The reset signs out every device; give Firebase a moment, then log in with the new password
            await new Promise((r) => setTimeout(r, 1500))
            try {
              const { customToken } = await api.auth.passwordLogin(ticket.identifier, password)
              await signInWithToken(customToken)
              toast.success(t({ en: "Password updated — you’re logged in", km: "បានប្តូរពាក្យសម្ងាត់ — អ្នកបានចូលហើយ" }))
              router.replace("/home")
            } catch {
              toast.success(t({ en: "Password updated. Log in with it now.", km: "បានប្តូរពាក្យសម្ងាត់។ សូមចូលឥឡូវនេះ។" }))
              router.replace("/login")
            }
          } catch (err) {
            setError(err)
            setBusy(false)
          }
        }}
      >
        {ticket && (
          <div className="flex flex-col gap-2">
            <span className="text-label-m">
              {t({ en: "Code from the email", km: "លេខកូដពីអ៊ីមែល" })}{" "}
              <span className="font-normal text-faint">
                ({ticket.identifier.includes("@") ? maskEmail(ticket.identifier) : `@${ticket.identifier}`})
              </span>
            </span>
            <CodeInput
              value={code}
              autoFocus={false}
              error={hasCode(error, "INVALID_CODE", "CODE_EXPIRED", "TOO_MANY_ATTEMPTS")}
              onChange={(v) => {
                setCode(v)
                if (hasCode(error, "INVALID_CODE", "CODE_EXPIRED", "TOO_MANY_ATTEMPTS")) setError(null)
              }}
            />
            <button
              type="button"
              disabled={resendLeft > 0}
              className="inline-flex min-h-6 w-fit items-center text-label-m text-brand-text hover:underline disabled:text-faint disabled:no-underline"
              onClick={async () => {
                try {
                  const again = await api.auth.sendEmailCode(ticket.identifier, "reset_password")
                  setResendLeft(again.resendAfterSeconds)
                  setCode("")
                  toast.success(t({ en: "New code sent", km: "បានផ្ញើលេខកូដថ្មី" }))
                } catch (e) {
                  setError(e)
                  if (e instanceof ApiError && e.retryAfter) setResendLeft(e.retryAfter)
                }
              }}
            >
              {resendLeft > 0
                ? t({
                    en: `Send a new code in ${formatClock(resendLeft)}`,
                    km: `ផ្ញើលេខកូដថ្មីក្នុង ${formatClock(resendLeft)}`,
                  })
                : t({ en: "Send a new code", km: "ផ្ញើលេខកូដថ្មី" })}
            </button>
          </div>
        )}
        <PasswordField
          label={t({ en: "New password", km: "ពាក្យសម្ងាត់ថ្មី" })}
          name="password"
          icon={Lock}
          autoComplete="new-password"
          value={password}
          error={fieldErr.password}
          onChange={(e) => (setPassword(e.target.value), setFieldErr({}))}
        />
        <StrengthMeter value={password} />
        <PasswordField
          label={t({ en: "Confirm password", km: "បញ្ជាក់ពាក្យសម្ងាត់" })}
          name="confirm"
          icon={Lock}
          autoComplete="new-password"
          value={confirm}
          error={fieldErr.confirm}
          onChange={(e) => (setConfirm(e.target.value), setFieldErr({}))}
        />
        <p className="rounded-[14px] bg-subtle px-3.5 py-2.5 text-body-s text-muted-foreground">
          {t({
            en: "For your safety, changing your password logs you out on every other device.",
            km: "ដើម្បីសុវត្ថិភាព ការប្តូរពាក្យសម្ងាត់នឹងចាកចេញពីឧបករណ៍ផ្សេងទាំងអស់។",
          })}
        </p>
        <FormError error={error} />
        <SubmitButton size="lg" className="press" disabled={busy || !ticket}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {t({ en: "Save and log in", km: "រក្សាទុក ហើយចូល" })}
        </SubmitButton>
      </form>
    </>
  )
}
