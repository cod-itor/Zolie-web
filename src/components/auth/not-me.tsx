"use client"

/**
 * /not-me?token=… — the "That wasn't me" link in login-alert emails.
 * One explicit tap (not on page load, so link scanners in mail apps can't trigger it) calls
 * POST /auth/not-me, which logs out every device of the account; then we point to a password change.
 */
import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { KeyRound, Loader2, ShieldAlert, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { api, hasCode } from "@/lib/api"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"

import { FormError, Heading } from "./forms"

export function NotMeForm() {
  const { t } = useLocale()
  const token = useSearchParams().get("token")?.trim() ?? ""
  const session = useSession()
  const [state, setState] = useState<"ask" | "busy" | "done">("ask")
  const [error, setError] = useState<unknown>(null)
  const [linkBad, setLinkBad] = useState(false)

  const confirm = async () => {
    setState("busy")
    setError(null)
    setLinkBad(false)
    try {
      await api.auth.notMe(token)
      // Every session was revoked on the server; end this browser's too
      if (session.status !== "signed-out") await session.signOut()
      setState("done")
    } catch (e) {
      // INVALID_CODE here means the link (not a typed code) is wrong, expired or already used
      setLinkBad(hasCode(e, "INVALID_CODE"))
      setError(hasCode(e, "INVALID_CODE") ? null : e)
      setState("ask")
    }
  }

  const badge = (icon: React.ReactNode, tone: string) => (
    <span className={`mb-5 flex size-14 animate-pop items-center justify-center rounded-[16px] ${tone}`}>{icon}</span>
  )

  if (!token)
    return (
      <>
        {badge(<ShieldAlert className="size-7" />, "bg-danger-soft text-danger")}
        <Heading
          title={t({ en: "This link is incomplete", km: "តំណនេះមិនពេញលេញ" })}
          sub={t({
            en: "Open the “That wasn’t me” link from the email again, or log in and check Login activity in Settings.",
            km: "សូមបើកតំណ «នោះមិនមែនខ្ញុំ» ពីអ៊ីមែលម្តងទៀត ឬចូល ហើយពិនិត្យសកម្មភាពចូលក្នុងការកំណត់។",
          })}
        />
        <Button size="lg" className="w-full press" asChild>
          <Link href="/login">{t({ en: "Log in", km: "ចូល" })}</Link>
        </Button>
      </>
    )

  if (state === "done")
    return (
      <div aria-live="polite">
        {badge(<ShieldCheck className="size-7" />, "bg-success-soft text-success")}
        <Heading
          title={t({ en: "We logged out every device", km: "យើងបានចាកចេញពីឧបករណ៍ទាំងអស់" })}
          sub={t({
            en: "Nobody can use your account now. Change your password so whoever logged in can’t get back in.",
            km: "គ្មាននរណាអាចប្រើគណនីរបស់អ្នកបានទេឥឡូវនេះ។ សូមប្តូរពាក្យសម្ងាត់ ដើម្បីកុំឲ្យអ្នកដែលបានចូល អាចចូលវិញបាន។",
          })}
        />
        <Button size="lg" className="w-full press" asChild>
          <Link href="/forgot-password">
            <KeyRound /> {t({ en: "Change my password", km: "ប្តូរពាក្យសម្ងាត់" })}
          </Link>
        </Button>
        <p className="mt-3 text-center">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center text-label-m text-foreground hover:underline"
          >
            {t({ en: "Back to log in", km: "ត្រឡប់ទៅការចូល" })}
          </Link>
        </p>
      </div>
    )

  return (
    <>
      {badge(<ShieldAlert className="size-7" />, "bg-danger-soft text-danger")}
      <Heading
        title={t({ en: "That wasn’t you?", km: "នោះមិនមែនអ្នកទេ?" })}
        sub={t({
          en: "We’ll log out every device on your account right away, including this one. Then you can set a new password.",
          km: "យើងនឹងចាកចេញពីឧបករណ៍ទាំងអស់ក្នុងគណនីរបស់អ្នកភ្លាមៗ រួមទាំងឧបករណ៍នេះ។ បន្ទាប់មកអ្នកអាចកំណត់ពាក្យសម្ងាត់ថ្មី។",
        })}
      />
      <FormError error={error} className="mb-4" />
      {linkBad && (
        <p
          role="alert"
          className="mb-4 animate-fade-in rounded-[14px] bg-danger-soft px-3.5 py-2.5 text-body-s text-danger"
        >
          {t({
            en: "This link isn’t valid any more (it may have expired or been used). Log in and check Login activity in Settings.",
            km: "តំណនេះលែងមានសុពលភាពហើយ (ប្រហែលផុតកំណត់ ឬបានប្រើរួច)។ សូមចូល ហើយពិនិត្យសកម្មភាពចូលក្នុងការកំណត់។",
          })}
        </p>
      )}
      <Button
        size="lg"
        variant="destructive"
        className="w-full press"
        disabled={state === "busy"}
        onClick={() => void confirm()}
      >
        {state === "busy" ? <Loader2 className="animate-spin" /> : null}
        {t({ en: "Log out every device", km: "ចាកចេញពីឧបករណ៍ទាំងអស់" })}
      </Button>
      <p className="mt-3 text-center">
        <Link href="/home" className="inline-flex min-h-11 items-center text-label-m text-foreground hover:underline">
          {t({ en: "It was me — cancel", km: "វាគឺខ្ញុំ — បោះបង់" })}
        </Link>
      </p>
    </>
  )
}
