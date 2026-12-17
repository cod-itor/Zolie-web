import type { Metadata } from "next"
import { Check, ShieldCheck } from "lucide-react"

import { AsideCard, AuthShell, Tx } from "@/components/auth/auth-shell"
import { NewPasswordForm } from "@/components/auth/forms"

export const metadata: Metadata = { title: "Set a new password" }

export default function NewPasswordPage() {
  return (
    <AuthShell
      topPrompt={{ en: "Remembered it?", km: "នឹកឃើញវិញហើយ?" }}
      topLink={{ label: { en: "Log in", km: "ចូល" }, href: "/login" }}
      aside={
        <AsideCard icon={<ShieldCheck />} title={{ en: "What happens next", km: "អ្វីដែលនឹងកើតឡើងបន្ទាប់" }} tone="success">
          <ul className="flex flex-col gap-3">
            {[
              { en: "You’ll be logged in right away", km: "អ្នកនឹងចូលភ្លាមៗ" },
              { en: "Every other device is logged out", km: "ឧបករណ៍ផ្សេងទៀតទាំងអស់នឹងត្រូវចាកចេញ" },
              { en: "Use the new password on the Zolie app too", km: "ប្រើពាក្យសម្ងាត់ថ្មីនៅលើកម្មវិធី Zolie ផងដែរ" },
            ].map((t) => (
              <li key={t.en} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-success" /> <Tx {...t} />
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
