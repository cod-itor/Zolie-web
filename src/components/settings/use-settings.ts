"use client"

/**
 * PATCH /me/settings with an optimistic update of the session's `me` (which every screen reads — so that
 * update runs in a transition and never blocks the tap; the controls flip their own local state first),
 * rolled back field-by-field with a toast if it fails, then reconciled with the server's answer.
 */
import { startTransition, useCallback, useEffect, useRef } from "react"
import { toast } from "sonner"

import { api, errorMessage } from "@/lib/api"
import { useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import type { SettingsResponse, UpdateSettingsRequest } from "@/types/api"

import { applySettings, reconcileSettings, revertSettings } from "./settings-utils"

export function useSaveSettings() {
  const { me, setMe } = useSession()
  const { t, locale } = useLocale()
  const latest = useRef(me)
  useEffect(() => {
    latest.current = me
  }, [me])

  return useCallback(
    async (patch: UpdateSettingsRequest, opts?: { success?: string }): Promise<SettingsResponse | null> => {
      const cur = latest.current
      if (!cur) return null
      const before = cur.settings
      const next = applySettings(cur, patch)
      latest.current = next
      startTransition(() => setMe(next))
      try {
        const s = await api.me.updateSettings(patch)
        const now = latest.current ?? next
        const merged = reconcileSettings(now, s)
        latest.current = merged
        startTransition(() => setMe(merged))
        if (opts?.success) toast.success(opts.success)
        return s
      } catch (e) {
        const now = latest.current ?? next
        const reverted = revertSettings(now, before, patch)
        latest.current = reverted
        startTransition(() => setMe(reverted))
        toast.error(t({ en: "Couldn’t save that setting", km: "មិនអាចរក្សាទុកការកំណត់បានទេ" }), {
          description: errorMessage(e, locale),
        })
        return null
      }
    },
    [setMe, t, locale],
  )
}
