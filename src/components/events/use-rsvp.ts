"use client"

import { useCallback, useRef, useState } from "react"
import { useSWRConfig } from "swr"
import { toast } from "sonner"

import { useAuthGate } from "@/components/guest/auth-gate"
import { api } from "@/lib/api"
import { optimistic } from "@/lib/api/optimistic"
import { useLocale } from "@/lib/i18n/locale"
import type { EventResponse, RsvpStatus } from "@/types/api"

import { applyRsvp, eventKey, nextRsvp } from "./event-utils"

/**
 * Optimistic RSVP: PUT /events/{id}/rsvp {status} or DELETE /events/{id}/rsvp.
 * The new state shows instantly (status + counts), then is replaced by the server's EventResponse;
 * on failure it rolls back with a toast. Every write goes to the shared event cache (keys.event)
 * and to `onChange`, so the list a card lives in stays in sync. Guests get the join prompt.
 */
export function useRsvp(event: EventResponse, onChange?: (e: EventResponse) => void) {
  const gate = useAuthGate()
  const { mutate } = useSWRConfig()
  const { t, locale } = useLocale()
  const [busy, setBusy] = useState(false)
  // Each tap gets a number; only the newest request may reconcile (fast double taps)
  const seq = useRef(0)

  const write = useCallback(
    (e: EventResponse) => {
      onChange?.(e)
      void mutate(eventKey(e.id), e, { revalidate: false })
    },
    [mutate, onChange],
  )

  const set = useCallback(
    async (tapped: RsvpStatus) => {
      if (gate({ action: "more", name: event.title })) return
      const before = event
      const next = nextRsvp(event.myRsvp, tapped)
      const mine = ++seq.current
      setBusy(true)
      await optimistic({
        apply: () => write(applyRsvp(before, next)),
        rollback: () => mine === seq.current && write(before),
        request: () => (next ? api.events.rsvp(event.id, next) : api.events.removeRsvp(event.id)),
        onSuccess: (res) => {
          if (mine !== seq.current) return
          write(res)
          if (next === "going") {
            toast.success(t({ en: `You’re going to ${res.title}`, km: `អ្នកនឹងទៅ ${res.title}` }), {
              description: t({ en: "We’ll remind you before it starts.", km: "យើងនឹងរំលឹកអ្នកមុនពេលចាប់ផ្តើម។" }),
            })
          }
        },
        failMessage: t({ en: "Couldn’t update your RSVP", km: "មិនអាចកែការឆ្លើយតបរបស់អ្នកបានទេ" }),
        locale,
      })
      if (mine === seq.current) setBusy(false)
    },
    [event, gate, locale, t, write],
  )

  return { rsvp: event.myRsvp, set, busy }
}
