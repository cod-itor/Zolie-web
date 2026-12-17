import { Suspense } from "react"
import type { Metadata } from "next"

import { inboxAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { EmailCodeLogin } from "@/components/auth/forms"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = { title: "Log in with email code" }

export default function EmailCodePage() {
  return (
    <AuthShell
      topPrompt={{ en: "Prefer a password?", km: "ចង់ប្រើពាក្យសម្ងាត់?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={inboxAside}
    >
      <Suspense>
        <EmailCodeLogin />
      </Suspense>
    </AuthShell>
  )
}
