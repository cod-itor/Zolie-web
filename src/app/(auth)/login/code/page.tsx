import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { EmailCodeLogin } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Log in with email code" }

export default function EmailCodePage() {
  return (
    <AuthShell topPrompt="Prefer a password?" topLink={{ label: "Log in", href: "/login" }} aside={inboxAside}>
      <EmailCodeLogin />
    </AuthShell>
  )
}
