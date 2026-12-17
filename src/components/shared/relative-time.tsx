"use client"

import { useEffect, useState } from "react"

import { USE_MOCKS } from "@/lib/api/config"
import { DEMO_NOW } from "@/lib/api/config"
import { shortDate, timeAgo } from "@/lib/format"

/**
 * "2h" / "5m ago". Server HTML stays deterministic: demo mode uses the fixed demo
 * clock; live mode first shows the date, then switches to relative time in the browser.
 */
export function RelativeTime({ iso, long = false, className }: { iso: string; long?: boolean; className?: string }) {
  const [label, setLabel] = useState(() => (USE_MOCKS ? timeAgo(iso, DEMO_NOW, long) : shortDate(iso)))
  useEffect(() => {
    if (USE_MOCKS) return
    const update = () => setLabel(timeAgo(iso, Date.now(), long))
    update()
    const id = setInterval(update, 60_000)
    return () => clearInterval(id)
  }, [iso, long])
  return (
    <time dateTime={iso} className={className}>
      {label}
    </time>
  )
}
