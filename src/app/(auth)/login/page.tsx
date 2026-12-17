import { Suspense } from "react"
import type { Metadata } from "next"

import { loginAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/forms"

/** Public page: keep Next's instant-navigation check on (see next.config.ts) */
export const instant = true

export const metadata: Metadata = { title: "Log in" }

export default function LoginPage() {
  return (
    <AuthShell
      topPrompt={{ en: "New to Zolie?", km: "ថ្មីនៅ Zolie?" }}
      topLink={{ label: { en: "Sign up", km: "ចុះឈ្មោះ" }, href: "/signup" }}
      aside={loginAside}
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
