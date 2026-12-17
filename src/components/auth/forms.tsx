"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeft, ArrowRight, AtSign, Camera, Check, Clock, Lock, Mail, User } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { cn } from "@/lib/utils"

import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { authRequest } from "@/lib/api/mutations"
import { interestOptions } from "@/mocks/more"
import { av } from "@/mocks/users"

import { CodeInput, GoogleMark, OrDivider, PasswordField, StrengthMeter, TextField, passwordStrength } from "./fields"

function Heading({ title, km, sub }: { title: string; km?: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-[34px] leading-[42px] font-extrabold tracking-[-0.02em] sm:text-[40px] sm:leading-[48px]">
        {title}
      </h1>
      {km && (
        <p lang="km" className="mt-1 font-khmer text-km-body text-muted-foreground">
          {km}
        </p>
      )}
      <p className="mt-2 text-body-m text-muted-foreground">{sub}</p>
    </div>
  )
}

/* ─────────────── Log in ─────────────── */
const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean(),
})

export function LoginForm() {
  const router = useRouter()
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", remember: true },
  })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form
  return (
    <>
      <Heading title="Welcome back" km="សូមស្វាគមន៍ការត្រឡប់មកវិញ" sub="Log in with your email or username." />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          await authRequest("login", v)
          toast.success("Welcome back, Sreypich 👋")
          router.push("/home")
        })}
      >
        <TextField
          label="Email or username"
          icon={User}
          autoComplete="username"
          placeholder="you@email.com"
          error={errors.identifier?.message}
          {...register("identifier")}
        />
        <PasswordField
          label="Password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Your password"
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2.5 text-body-m text-muted-foreground">
            <Checkbox defaultChecked onCheckedChange={(c) => form.setValue("remember", c === true)} />
            Keep me logged in
          </label>
          <Link href="/forgot-password" className="rounded-sm text-label-m text-brand-text hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <div className="mt-5 flex flex-col gap-3">
        <OrDivider />
        <Button
          variant="outline"
          size="lg"
          onClick={() => toast("Google sign-in opens in a popup when connected to ZolieAPI")}
        >
          <GoogleMark /> Continue with Google
        </Button>
        <Button variant="secondary" size="lg" asChild>
          <Link href="/login/code">
            <Mail /> Log in with email code
          </Link>
        </Button>
      </div>
      <p className="mt-5 text-center text-body-m text-muted-foreground">
        New to Zolie?{" "}
        <Link href="/signup" className="font-semibold text-brand-text hover:underline">
          Create an account
        </Link>
      </p>
      <p className="mt-2 text-center">
        <Link href="/guest" className="text-label-m text-foreground hover:underline">
          Just looking? Browse as a guest
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Email code (passwordless) ─────────────── */
function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  return [left, () => setLeft(seconds)] as const
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@")
  if (!domain) return email
  return `${name[0]}•••••${name.slice(-3)}@${domain}`
}

export function CodeStep({
  email,
  onVerified,
  onBack,
  alt,
}: {
  email: string
  onVerified: () => void
  onBack?: () => void
  alt?: React.ReactNode
}) {
  const [code, setCode] = useState("")
  const [error, setError] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [left, restart] = useCountdown(42)

  async function verify(value = code) {
    if (value.length < 6) return
    setVerifying(true)
    await authRequest("verify-code", { email, code: value })
    setVerifying(false)
    // Demo rule: 000000 is treated as a wrong code so the error state can be seen.
    if (value === "000000") {
      setError(true)
      return
    }
    onVerified()
  }

  return (
    <>
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="mb-6 flex size-10 items-center justify-center rounded-full bg-subtle outline-none hover:bg-pressed focus-visible:shadow-focus"
        >
          <ArrowLeft className="size-5" />
        </button>
      )}
      <span className="mb-5 flex size-14 items-center justify-center rounded-[16px] bg-brand-soft text-brand-text">
        <Mail className="size-6" />
      </span>
      <Heading
        title="Check your email"
        sub={`Enter the 6-digit code we sent to ${maskEmail(email)}. It expires in 10 minutes.`}
      />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void verify()
        }}
      >
        <CodeInput
          value={code}
          error={error}
          onChange={(v) => {
            setCode(v)
            setError(false)
          }}
          onComplete={(v) => void verify(v)}
        />
        {error ? (
          <p role="alert" className="text-body-s text-danger">
            That code didn’t match. Check the newest email from Zolie, or send a new code.
          </p>
        ) : (
          <p className="flex items-center gap-2 text-body-s text-muted-foreground" aria-live="polite">
            <Clock className="size-4" />
            {left > 0 ? (
              <>
                Resend code in{" "}
                <strong className="text-foreground tabular-nums">0:{left.toString().padStart(2, "0")}</strong>
              </>
            ) : (
              <button
                type="button"
                className="font-semibold text-brand-text hover:underline"
                onClick={() => {
                  restart()
                  toast.success("New code sent")
                }}
              >
                Send a new code
              </button>
            )}
          </p>
        )}
        <Button type="submit" size="lg" disabled={code.length < 6 || verifying}>
          {verifying ? "Checking…" : "Verify"}
        </Button>
      </form>
      {alt && <div className="mt-4 text-center">{alt}</div>}
    </>
  )
}

export function EmailCodeLogin() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string>()
  if (sent)
    return (
      <CodeStep
        email={email}
        onBack={() => setSent(false)}
        onVerified={() => {
          toast.success("You’re in 🎉")
          router.push("/home")
        }}
        alt={
          <Link href="/login" className="text-label-m text-foreground hover:underline">
            Use password instead
          </Link>
        }
      />
    )
  return (
    <>
      <span className="mb-5 flex size-14 items-center justify-center rounded-[16px] bg-brand-soft text-brand-text">
        <Mail className="size-6" />
      </span>
      <Heading title="Log in with a code" sub="No password needed. We’ll email you a 6-digit code." />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!z.email().safeParse(email.trim()).success) {
            setError("Enter a valid email address")
            return
          }
          await authRequest("email-code", { email })
          setSent(true)
        }}
      >
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          error={error}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(undefined)
          }}
        />
        <Button type="submit" size="lg">
          Send code <ArrowRight />
        </Button>
      </form>
      <p className="mt-5 text-center">
        <Link href="/login" className="text-label-m text-foreground hover:underline">
          Use password instead
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Sign up · step 1 ─────────────── */
const signupSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .refine((p) => passwordStrength(p) >= 2, "Add a number or mix upper and lower case"),
})

export function SignupForm() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { email: "", password: "" },
  })
  const password = useWatch({ control, name: "password" })
  return (
    <>
      <Heading title="Create your account" km="បង្កើតគណនីរបស់អ្នក" sub="It’s free. Takes about a minute." />
      <Button
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => toast("Google sign-up opens in a popup when connected to ZolieAPI")}
      >
        <GoogleMark /> Sign up with Google
      </Button>
      <div className="my-5">
        <OrDivider label="or with email" />
      </div>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          await authRequest("signup", v)
          sessionStorage.setItem("zolie-signup-email", v.email)
          router.push("/signup/verify")
        })}
      >
        <TextField
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@email.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <PasswordField
          label="Password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password?.message}
          {...register("password")}
        />
        <StrengthMeter value={password} />
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Create account
        </Button>
        <p className="text-center text-caption text-faint">
          By continuing you agree to our{" "}
          <Link href="/settings/help" className="underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/settings/help" className="underline">
            Privacy Policy
          </Link>
          . You must be 13 or older.
        </p>
      </form>
      <p className="mt-4 text-center text-body-m text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-text hover:underline">
          Log in
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Sign up · step 2 ─────────────── */
const DEMO_EMAIL = "sreypich.k@gmail.com"
const noopSubscribe = () => () => {}

export function VerifyEmail() {
  const router = useRouter()
  // The email typed on step 1 (kept in sessionStorage), read without a render-then-update flash
  const email = useSyncExternalStore(
    noopSubscribe,
    () => sessionStorage.getItem("zolie-signup-email") ?? DEMO_EMAIL,
    () => DEMO_EMAIL,
  )
  return (
    <CodeStep
      email={email}
      onVerified={() => router.push("/signup/profile")}
      alt={
        <Link href="/signup" className="text-label-m text-foreground hover:underline">
          Wrong email? Change it
        </Link>
      }
    />
  )
}

/* ─────────────── Sign up · step 3 ─────────────── */
const TAKEN = ["dara.pp", "malis.m", "visal.rides", "zolie", "admin"]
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

const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "At least 3 characters")
    .max(30)
    .regex(/^[a-z0-9._]+$/, "Use lowercase letters, numbers, dots and underscores")
    .refine((u) => !TAKEN.includes(u), "That username is taken — try adding a number or a dot"),
  displayName: z.string().trim().min(1, "Add a name people know you by").max(40),
  day: z.string().min(1, "Pick a day"),
  month: z.string().min(1, "Pick a month"),
  year: z.string().min(1, "Pick a year"),
  agree: z.literal(true, { error: "Please agree to continue" }),
})

export function ProfileForm({ onPreview }: { onPreview?: (p: { username: string; displayName: string }) => void }) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    defaultValues: {
      username: "sreypich.k",
      displayName: "Sreypich Kim",
      day: "12",
      month: "June",
      year: "1999",
      agree: undefined as unknown as true,
    },
  })
  const username = useWatch({ control, name: "username" })
  const displayName = useWatch({ control, name: "displayName" })
  const [day, month, year] = useWatch({ control, name: ["day", "month", "year"] })
  useEffect(() => onPreview?.({ username, displayName }), [username, displayName, onPreview])
  const usernameOk = !errors.username && username.length >= 3
  return (
    <>
      <Heading title="Finish your profile" sub="This is how people find you on Zolie." />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => (await authRequest("profile", v), router.push("/signup/interests")))}
      >
        <div className="flex items-center gap-4">
          <span className="relative">
            <UserAvatar src={av("sreypich")} alt="Your photo" size={64} />
            <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full border-2 border-surface bg-primary text-white">
              <Camera className="size-3.5" />
            </span>
          </span>
          <Button type="button" variant="secondary" size="sm">
            Add photo
          </Button>
        </div>
        <TextField
          label="Username"
          icon={AtSign}
          autoComplete="username"
          autoCapitalize="none"
          error={errors.username?.message}
          success={usernameOk ? `zolie.app/${username} is available` : undefined}
          {...register("username")}
        />
        <TextField
          label="Display name"
          autoComplete="name"
          error={errors.displayName?.message}
          {...register("displayName")}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-label-m">Date of birth</legend>
          <div className="grid grid-cols-[1fr_1.4fr_1.2fr] gap-2">
            <SelectBox
              label="Day"
              value={day}
              onChange={(v) => setValue("day", v, { shouldValidate: true })}
              options={Array.from({ length: 31 }, (_, i) => String(i + 1))}
            />
            <SelectBox
              label="Month"
              value={month}
              onChange={(v) => setValue("month", v, { shouldValidate: true })}
              options={MONTHS}
            />
            <SelectBox
              label="Year"
              value={year}
              onChange={(v) => setValue("year", v, { shouldValidate: true })}
              options={Array.from({ length: 80 }, (_, i) => String(2013 - i))}
            />
          </div>
          <p className="text-caption text-faint">
            Not shown on your profile. Under 18? Your account starts private and Sneh stays off.
          </p>
        </fieldset>
        <label className="flex items-start gap-2.5 text-body-m text-muted-foreground">
          <Checkbox
            className="mt-0.5"
            onCheckedChange={(c) => setValue("agree", (c === true) as true, { shouldValidate: true })}
            aria-invalid={!!errors.agree}
          />
          <span>
            I agree to the{" "}
            <Link href="/settings/help" className="text-brand-text hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/settings/help" className="text-brand-text hover:underline">
              Privacy Policy
            </Link>
          </span>
        </label>
        {errors.agree && (
          <p role="alert" className="-mt-3 text-caption text-danger">
            {errors.agree.message}
          </p>
        )}
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Continue
        </Button>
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

/* ─────────────── Sign up · step 4 ─────────────── */
export function InterestsForm({ onChange }: { onChange?: (picked: string[]) => void }) {
  const router = useRouter()
  const [picked, setPicked] = useState<string[]>(["Street food", "Islands & beaches", "Photography", "Art & design"])
  useEffect(() => onChange?.(picked), [picked, onChange])
  const toggle = (l: string) => setPicked((p) => (p.includes(l) ? p.filter((x) => x !== l) : [...p, l]))
  const enough = picked.length >= 3
  return (
    <>
      <Heading
        title="What are you into?"
        km="ជ្រើសរើសចំណាប់អារម្មណ៍យ៉ាងហោចណាស់ ៣"
        sub="Pick at least 3. We use these to fill your feed and suggest events."
      />
      <ul className="flex flex-wrap gap-2" aria-label="Interests">
        {interestOptions.map((o) => {
          const on = picked.includes(o.label)
          return (
            <li key={o.label}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(o.label)}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-full border px-4 text-label-m transition-colors outline-none focus-visible:shadow-focus",
                  on
                    ? "border-primary/40 bg-brand-soft text-on-soft"
                    : "border-line-default bg-surface text-foreground hover:bg-subtle",
                )}
              >
                <span aria-hidden="true">{o.emoji}</span> {o.label}
                {on && <Check className="size-4" />}
              </button>
            </li>
          )
        })}
      </ul>
      <p
        aria-live="polite"
        className={cn(
          "mt-5 flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-body-s",
          enough ? "bg-success-soft text-success" : "bg-subtle text-muted-foreground",
        )}
      >
        {enough ? <Check className="size-4" /> : null}
        {enough
          ? `${picked.length} picked — nice. You can change these any time.`
          : `Pick ${3 - picked.length} more to continue`}
      </p>
      <Button
        size="lg"
        className="mt-5 w-full"
        disabled={!enough}
        onClick={() => (toast.success("Welcome to Zolie 🎉"), router.push("/home"))}
      >
        Start exploring <ArrowRight />
      </Button>
      <p className="mt-3 text-center">
        <Link href="/home" className="text-label-m text-foreground hover:underline">
          Skip for now
        </Link>
      </p>
    </>
  )
}

/* ─────────────── Forgot password ─────────────── */
export function ForgotPasswordForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string>()
  const [sent, setSent] = useState(false)
  if (sent)
    return (
      <CodeStep
        email={email}
        onBack={() => setSent(false)}
        onVerified={() => router.push("/forgot-password/new")}
        alt={
          <Link href="/login" className="text-label-m text-foreground hover:underline">
            Back to log in
          </Link>
        }
      />
    )
  return (
    <>
      <span className="mb-5 flex size-14 items-center justify-center rounded-[16px] bg-brand-soft text-brand-text">
        <Lock className="size-6" />
      </span>
      <Heading
        title="Forgot your password?"
        sub="Enter the email on your account and we’ll send you a code to reset it."
      />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!z.email().safeParse(email.trim()).success) return setError("Enter a valid email address")
          await authRequest("forgot-password", { email })
          setSent(true)
        }}
      >
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          error={error}
          onChange={(e) => (setEmail(e.target.value), setError(undefined))}
        />
        <Button type="submit" size="lg">
          Send reset code
        </Button>
      </form>
      <p className="mt-5 text-center">
        <Link href="/login" className="text-label-m text-foreground hover:underline">
          Back to log in
        </Link>
      </p>
    </>
  )
}

const newPwSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters"),
    confirm: z.string(),
    signOut: z.boolean(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don’t match" })

export function NewPasswordForm() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof newPwSchema>>({
    resolver: zodResolver(newPwSchema),
    defaultValues: { password: "", confirm: "", signOut: true },
  })
  const password = useWatch({ control, name: "password" })
  return (
    <>
      <Heading title="Set a new password" sub="Pick something you don’t use anywhere else." />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(async (v) => {
          await authRequest("reset-password", v)
          toast.success("Password updated — you’re logged in")
          router.push("/home")
        })}
      >
        <PasswordField
          label="New password"
          icon={Lock}
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <StrengthMeter value={password} />
        <PasswordField
          label="Confirm password"
          icon={Lock}
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <label className="flex items-center gap-2.5 text-body-m text-muted-foreground">
          <Checkbox defaultChecked onCheckedChange={(c) => setValue("signOut", c === true)} />
          Log out of other devices
        </label>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          Save and log in
        </Button>
      </form>
    </>
  )
}
