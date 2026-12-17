import { Suspense } from "react"
import type { Metadata } from "next"

import { AuthShell } from "@/components/auth/auth-shell"
import { NotMeForm } from "@/components/auth/not-me"

export const metadata: Metadata = { title: "Secure your account", robots: { index: false } }

/** "That wasn't me" link from login-alert emails (…/not-me?token=…) */
export default function NotMePage() {
  return (
    <AuthShell
      topPrompt={{ en: "Need help?", km: "ត្រូវការជំនួយ?" }}
      topLink={{ label: { en: "Help", km: "ជំនួយ" }, href: "/settings/help" }}
    >
      <Suspense>
        <NotMeForm />
      </Suspense>
    </AuthShell>
  )
}
