import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "@/components/auth/forms"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = { title: "Reset your password" }

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      topPrompt={{ en: "Remembered it?", km: "នឹកឃើញវិញហើយ?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={inboxAside}
    >
      <ForgotPasswordForm />
    </AuthShell>
  )
}
