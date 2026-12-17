import type { Metadata } from "next"

import { signupAside } from "@/components/auth/aside-cards"
import { AuthShell, StepBar } from "@/components/auth/auth-shell"
import { SignupForm } from "@/components/auth/forms"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = { title: "Create your account" }

export default function SignupPage() {
  return (
    <AuthShell
      topPrompt={{ en: "Already have an account?", km: "មានគណនីរួចហើយ?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={signupAside}
    >
      <StepBar step={1} label={{ en: "Account", km: "គណនី" }} />
      <SignupForm />
    </AuthShell>
  )
}
