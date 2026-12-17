"use client"

import { useState } from "react"
import { Lock, Mail, ShieldCheck, Smartphone } from "lucide-react"
import { toast } from "sonner"

import { PasswordField, StrengthMeter } from "@/components/auth/fields"
import { Button } from "@/components/ui/button"

import { ToggleRow } from "./settings-controls"

export function SecurityForm() {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [error, setError] = useState<string>()
  return (
    <>
      <form
        noValidate
        className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!current) return setError("Enter your current password")
          if (next.length < 8) return setError("New password needs at least 8 characters")
          setError(undefined)
          setCurrent("")
          setNext("")
          toast.success("Password changed")
        }}
      >
        <h2 className="text-title-m">Change password</h2>
        <PasswordField
          label="Current password"
          name="current"
          icon={Lock}
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
        <PasswordField
          label="New password"
          name="new"
          icon={Lock}
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={error}
        />
        <StrengthMeter value={next} />
        <Button type="submit" className="self-end">
          Update password
        </Button>
      </form>
      <section className="rounded-[24px] border border-line bg-surface p-5">
        <h2 className="text-title-m">Two-step login</h2>
        <p className="text-caption text-faint">Ask for a code when someone logs in from a new device</p>
        <div className="mt-3">
          <ToggleRow
            icon={<Mail />}
            title="Email code"
            description="Sent to s•••••h.k@gmail.com"
            defaultChecked
            settingKey="twoStep.email"
          />
          <ToggleRow icon={<Smartphone />} title="SMS code" description="+855 •• ••• 482" settingKey="twoStep.sms" />
        </div>
        <p className="mt-2 flex items-center gap-2 rounded-[14px] bg-success-soft px-3 py-2.5 text-label-s text-success">
          <ShieldCheck className="size-4" /> Your account is protected with email codes
        </p>
      </section>
    </>
  )
}
