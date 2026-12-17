import type { Metadata } from "next"
import { Check, ShieldCheck } from "lucide-react"

import { AsideCard, AuthShell } from "@/components/auth/auth-shell"
import { NewPasswordForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Set a new password" }

export default function NewPasswordPage() {
  return (
    <AuthShell
      topPrompt={{ en: "Remembered it?", km: "នឹកឃើញវិញហើយ?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={
        <AsideCard icon={<ShieldCheck />} title="What happens next" tone="success">
          <ul className="flex flex-col gap-3">
            {[
              "You’ll be logged in right away",
              "Every other device is logged out",
              "Use the new password on the Zolie app too",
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
