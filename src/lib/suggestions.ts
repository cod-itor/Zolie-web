/**
 * One-line reason under a suggested person ("Followed by Dara", "Near you", …).
 * English uses the server's `reasonLabel` (it can be specific, e.g. "Into Food · Phnom Penh");
 * Khmer is translated here from `reason`, since the server only sends English labels.
 */
import type { Copy } from "@/lib/i18n/locale"
import type { SuggestedUserResponse } from "@/types/api"

export function suggestionReason(
  it: Pick<SuggestedUserResponse, "reason" | "reasonLabel" | "mutualName" | "mutualCount">,
  t: (c: Copy) => string,
): string {
  if (it.reason === "mutual" && it.mutualName) {
    const others = (it.mutualCount ?? 1) - 1
    return others > 0
      ? t({
          en: `Followed by ${it.mutualName} and ${others} other${others === 1 ? "" : "s"}`,
          km: `តាមដានដោយ ${it.mutualName} និង ${others} នាក់ទៀត`,
        })
      : t({ en: `Followed by ${it.mutualName}`, km: `តាមដានដោយ ${it.mutualName}` })
  }
  const km: Record<SuggestedUserResponse["reason"], string> = {
    interest: "ចំណាប់អារម្មណ៍ដូចអ្នក",
    nearby: "នៅជិតអ្នក",
    mutual: "មានមិត្តរួម",
    follows_you: "តាមដានអ្នក",
    popular: "ពេញនិយមលើ Zolie",
  }
  const en: Record<SuggestedUserResponse["reason"], string> = {
    interest: "Shares your interests",
    nearby: "Near you",
    mutual: "Mutual friends",
    follows_you: "Follows you",
    popular: "Popular on Zolie",
  }
  return t({ en: it.reasonLabel || en[it.reason], km: km[it.reason] })
}
