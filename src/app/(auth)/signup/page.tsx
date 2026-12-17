import type { Metadata } from "next"

import { signupAside } from "@/components/auth/aside-cards"
import { AuthShell, StepBar } from "@/components/auth/auth-shell"
import { SignupForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Create your account" }

export default function SignupPage() {
  return (
    <AuthShell topPrompt="Already have an account?" topLink={{ label: "Log in", href: "/login" }} aside={signupAside}>
      <StepBar step={1} label="Account" />
      <SignupForm />
    </AuthShell>
  )
}
