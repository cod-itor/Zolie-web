import type { Metadata } from "next"
import { Check, ShieldCheck } from "lucide-react"

import { AsideCard, AuthShell } from "@/components/auth/auth-shell"
import { NewPasswordForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Set a new password" }

export default function NewPasswordPage() {
  return (
    <AuthShell
      topPrompt="Remembered it?"
      topLink={{ label: "Log in", href: "/login" }}
      aside={
        <AsideCard icon={<ShieldCheck />} title="What happens next" tone="success">
          <ul className="flex flex-col gap-3">
            {[
              "You’ll be logged in right away",
              "Other devices are logged out (you can untick this)",
              "We’ll email you to confirm the change",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-success" /> {t}
              </li>
            ))}
          </ul>
        </AsideCard>
      }
    >
      <NewPasswordForm />
    </AuthShell>
  )
}
