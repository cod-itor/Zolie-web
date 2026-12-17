import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Reset your password" }

export default function ForgotPasswordPage() {
  return (
    <AuthShell topPrompt="Remembered it?" topLink={{ label: "Log in", href: "/login" }} aside={inboxAside}>
      <ForgotPasswordForm />
    </AuthShell>
  )
}
