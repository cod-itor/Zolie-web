import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell, StepBar } from "@/components/auth/auth-shell"
import { VerifyEmail } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Verify your email" }

export default function VerifyPage() {
  return (
    <AuthShell
      compact
      topPrompt={{ en: "Already have an account?", km: "មានគណនីរួចហើយ?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={inboxAside}
    >
      <StepBar step={3} label={{ en: "Verify email", km: "ផ្ទៀងផ្ទាត់អ៊ីមែល" }} />
      <VerifyEmail />
    </AuthShell>
  )
}
