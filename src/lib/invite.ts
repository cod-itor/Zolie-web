"use client"

/**
 * "Invite friends" for empty states on a young network: the native share sheet where there is one
 * (phones), otherwise the link is copied with a toast. Nothing personal is put in the link.
 */
import { toast } from "sonner"

import type { Copy } from "@/lib/i18n/locale"

const SITE = "https://zolie.ditarector.tech"

/** Resolves true when the invite went out (shared, or the link was copied), false when cancelled or failed. */
export async function inviteFriends(t: (c: Copy) => string): Promise<boolean> {
  const url = `${SITE}/signup`
  const text = t({
    en: "Join me on Zolie — posts, Clips, events and chat, in Khmer and English.",
    km: "មកចូលរួម Zolie ជាមួយខ្ញុំ — ការបង្ហោះ ក្លីប ព្រឹត្តិការណ៍ និងការជជែក ជាភាសាខ្មែរ និងអង់គ្លេស។",
  })
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ title: "Zolie", text, url })
      return true
    }
  } catch (e) {
    // The person closed the share sheet: nothing to do
    if ((e as { name?: string })?.name === "AbortError") return false
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`)
    toast.success(t({ en: "Invite link copied", km: "បានចម្លងតំណអញ្ជើញ" }))
    return true
  } catch {
    toast(url)
    return false
  }
}
