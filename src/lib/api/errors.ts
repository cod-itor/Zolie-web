import type { ErrorCode } from "@/types/api"

/** Any failed API call. `code` is the backend's ErrorCode (or NETWORK_ERROR / SESSION_ENDED on the client). */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    /** Seconds from the Retry-After header (429 / 503) */
    public retryAfter?: number,
  ) {
    super(message)
    this.name = "ApiError"
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError

export const hasCode = (e: unknown, ...codes: ErrorCode[]) => isApiError(e) && codes.includes(e.code)

export type Locale = "en" | "km"

type Copy = { en: string; km: string }

/** Localized copy for the codes a person can actually do something about. */
const MESSAGES: Partial<Record<ErrorCode, Copy>> = {
  INVALID_CREDENTIALS: {
    en: "Wrong username, email or password.",
    km: "ឈ្មោះអ្នកប្រើ អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។",
  },
  INVALID_CODE: { en: "This code is not right.", km: "លេខកូដនេះមិនត្រឹមត្រូវទេ។" },
  CODE_EXPIRED: {
    en: "This code has expired. Ask for a new one.",
    km: "លេខកូដនេះផុតកំណត់ហើយ។ សូមស្នើលេខកូដថ្មី។",
  },
  TOO_MANY_ATTEMPTS: {
    en: "Too many wrong codes. Ask for a new one.",
    km: "បញ្ចូលលេខកូដខុសច្រើនដងពេក។ សូមស្នើលេខកូដថ្មី។",
  },
  RATE_LIMITED: { en: "Too many tries. Try again later.", km: "ព្យាយាមច្រើនដងពេក។ សូមព្យាយាមម្តងទៀតពេលក្រោយ។" },
  EMAIL_UNAVAILABLE: {
    en: "We couldn’t send the email right now. Try again in a moment.",
    km: "មិនអាចផ្ញើអ៊ីមែលបានទេឥឡូវនេះ។ សូមព្យាយាមម្តងទៀតបន្តិចទៀត។",
  },
  LOGIN_UNAVAILABLE: {
    en: "Logging in isn’t available right now. Try again in a moment.",
    km: "មិនអាចចូលបានទេឥឡូវនេះ។ សូមព្យាយាមម្តងទៀតបន្តិចទៀត។",
  },
  USERNAME_TAKEN: { en: "That username is taken.", km: "ឈ្មោះអ្នកប្រើនេះមានគេប្រើហើយ។" },
  EMAIL_TAKEN: { en: "This email already has an account.", km: "អ៊ីមែលនេះមានគណនីរួចហើយ។" },
  UNDER_13: { en: "You must be at least 13 years old.", km: "អ្នកត្រូវមានអាយុយ៉ាងហោចណាស់ ១៣ ឆ្នាំ។" },
  NETWORK_ERROR: {
    en: "You seem to be offline. Check your connection and try again.",
    km: "ហាក់ដូចជាគ្មានអ៊ីនធឺណិត។ សូមពិនិត្យការតភ្ជាប់ ហើយព្យាយាមម្តងទៀត។",
  },
  SESSION_ENDED: { en: "Your session ended. Log in again.", km: "វគ្គរបស់អ្នកបានបញ្ចប់។ សូមចូលម្តងទៀត។" },
  ACCOUNT_SUSPENDED: { en: "This account is suspended.", km: "គណនីនេះត្រូវបានផ្អាក។" },
  FILE_TOO_LARGE: { en: "The file is too big.", km: "ឯកសារធំពេក។" },
  STORAGE_UNAVAILABLE: {
    en: "Uploads aren’t available right now. Try again in a moment.",
    km: "មិនអាចផ្ទុកឡើងបានទេឥឡូវនេះ។ សូមព្យាយាមម្តងទៀត។",
  },
  INTERNAL_ERROR: { en: "Something went wrong. Try again.", km: "មានបញ្ហាអ្វីមួយ។ សូមព្យាយាមម្តងទៀត។" },
}

/** "You have 2 tries left" → "នៅសល់ ២ ដងទៀត" */
const KM_DIGITS = "០១២៣៤៥៦៧៨៩"
const toKmDigits = (s: string) => s.replace(/\d/g, (d) => KM_DIGITS[Number(d)])

/**
 * Human message for an error, in the given language.
 * INVALID_CODE keeps the "tries left" part the server adds.
 */
export function errorMessage(e: unknown, locale: Locale = "en"): string {
  if (!isApiError(e)) return locale === "km" ? MESSAGES.INTERNAL_ERROR!.km : MESSAGES.INTERNAL_ERROR!.en
  // A failed request while the browser is online is the server/network path, not "you're offline"
  if (e.code === "NETWORK_ERROR" && typeof navigator !== "undefined" && navigator.onLine) {
    return locale === "km" ? "មិនអាចភ្ជាប់ទៅ Zolie បានទេ។ សូមព្យាយាមម្តងទៀត។" : "Couldn’t reach Zolie. Try again in a moment."
  }
  if (e.code === "INVALID_CODE") {
    const tries = /(\d+) tr(?:y|ies) left/.exec(e.message)?.[1]
    const base = MESSAGES.INVALID_CODE![locale]
    if (!tries) return base
    return locale === "km"
      ? `${base} នៅសល់ ${toKmDigits(tries)} ដងទៀត។`
      : `${base} You have ${tries} ${tries === "1" ? "try" : "tries"} left.`
  }
  if (e.code === "RATE_LIMITED" && e.retryAfter) {
    const mins = Math.ceil(e.retryAfter / 60)
    if (e.retryAfter < 90) {
      return locale === "km"
        ? `ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ ${toKmDigits(String(e.retryAfter))} វិនាទី។`
        : `Too many tries. Wait ${e.retryAfter} seconds and try again.`
    }
    return locale === "km"
      ? `ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ ${toKmDigits(String(mins))} នាទី។`
      : `Too many tries. Wait ${mins} minutes and try again.`
  }
  const copy = MESSAGES[e.code]
  if (copy) return copy[locale]
  // Validation and rule errors carry a useful English message from the server
  if (e.message && e.status < 500) return e.message
  return MESSAGES.INTERNAL_ERROR![locale]
}
