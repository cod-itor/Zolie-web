"use client"

import { forwardRef, useState } from "react"
import { Eye, EyeOff, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"

/** Text field with label, leading icon, hint/error (Figma: Input — Default/Focus/Filled/Error). */
export const TextField = forwardRef<
  HTMLInputElement,
  React.ComponentProps<"input"> & {
    label: string
    icon?: LucideIcon
    hint?: React.ReactNode
    error?: string
    success?: string
    trailing?: React.ReactNode
  }
>(function TextField({ label, icon: Icon, hint, error, success, trailing, id, className, ...props }, ref) {
  const fieldId = id ?? props.name
  const describedBy = error ? `${fieldId}-error` : hint || success ? `${fieldId}-hint` : undefined
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={fieldId} className="text-label-m text-foreground">
        {label}
      </label>
      <div
        className={cn(
          "flex h-12 items-center gap-2.5 rounded-md border bg-subtle px-4 transition-[border-color,box-shadow,background-color] focus-within:bg-surface",
          error
            ? "border-danger focus-within:shadow-[0_0_0_4px_rgb(220_38_38/0.18)]"
            : "border-line focus-within:border-primary focus-within:shadow-focus",
        )}
      >
        {Icon && <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className="h-full min-w-0 flex-1 bg-transparent text-body-l text-foreground outline-none placeholder:text-faint"
          {...props}
        />
        {trailing}
      </div>
      {error ? (
        <p id={`${fieldId}-error`} role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : success ? (
        <p id={`${fieldId}-hint`} className="text-caption text-success">
          {success}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="text-caption text-faint">
          {hint}
        </p>
      ) : null}
    </div>
  )
})

export const PasswordField = forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<typeof TextField>, "type" | "trailing">
>(function PasswordField(props, ref) {
  const [show, setShow] = useState(false)
  return (
    <TextField
      ref={ref}
      type={show ? "text" : "password"}
      {...props}
      trailing={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      }
    />
  )
})

/** 0–4 strength score used for the "Strong · 12+ characters" hint */
export function passwordStrength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) s++
  return s
}

export function StrengthMeter({ value }: { value: string }) {
  if (!value) return null
  const s = passwordStrength(value)
  const label = ["Too short", "Weak", "Okay", "Good", "Strong"][s]
  return (
    <div className="-mt-1 flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("h-1 flex-1 rounded-full", i < s ? (s >= 3 ? "bg-success" : "bg-sun") : "bg-subtle")}
          />
        ))}
      </div>
      <span className={cn("text-caption", s >= 3 ? "text-success" : "text-warning")}>
        {label}
        {value.length >= 12 ? " · 12+ characters" : ""}
      </span>
    </div>
  )
}

/** 6-digit code boxes (Figma: OTP code — Empty/Typing/Complete/Error). */
export function CodeInput({
  value,
  onChange,
  error,
  onComplete,
}: {
  value: string
  onChange: (v: string) => void
  error?: boolean
  onComplete?: (v: string) => void
}) {
  return (
    <InputOTP
      maxLength={6}
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      inputMode="numeric"
      pattern="^[0-9]*$"
      autoFocus
      aria-label="6-digit code"
    >
      <InputOTPGroup className="gap-2 sm:gap-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <InputOTPSlot
            key={i}
            index={i}
            aria-invalid={error || undefined}
            className={cn(
              "h-[60px] w-[44px] rounded-[14px] border border-line bg-subtle text-[24px] font-bold text-foreground sm:w-[52px]",
              "first:rounded-[14px] first:border-l last:rounded-[14px]",
              "data-[active=true]:border-2 data-[active=true]:border-primary data-[active=true]:bg-surface data-[active=true]:ring-0",
              error && "border-danger bg-danger-soft text-danger",
            )}
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}

export function OrDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-caption text-faint" role="separator">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

/** Neutral "G" chip used on the Google button (as in the design). */
export function GoogleMark() {
  return (
    <span
      aria-hidden="true"
      className="flex size-6 items-center justify-center rounded-full bg-subtle text-label-s font-bold text-foreground"
    >
      G
    </span>
  )
}
