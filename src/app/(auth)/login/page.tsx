import type { Metadata } from "next"

import { loginAside } from "@/components/auth/aside-cards"
import { AuthShell } from "@/components/auth/auth-shell"
import { LoginForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Log in" }

export default function LoginPage() {
  return (
    <AuthShell topPrompt="New to Zolie?" topLink={{ label: "Sign up", href: "/signup" }} aside={loginAside}>
      <LoginForm />
    </AuthShell>
  )
}
