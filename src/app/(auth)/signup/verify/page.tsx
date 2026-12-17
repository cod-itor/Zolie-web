import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell, StepBar } from "@/components/auth/auth-shell"
import { VerifyEmail } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Verify your email" }

export default function VerifyPage() {
  return (
    <AuthShell topPrompt="Already have an account?" topLink={{ label: "Log in", href: "/login" }} aside={inboxAside}>
      <StepBar step={2} label="Verify email" />
      <VerifyEmail />
    </AuthShell>
  )
}
