"use client"

import { useSyncExternalStore } from "react"

import { DEMO_NOW, USE_MOCKS } from "@/lib/api/config"
import { greeting, todayLabel } from "@/lib/format"

const MINUTE = 60_000
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, MINUTE)
  return () => clearInterval(id)
}
// Rounded to the minute so the value stays stable between renders
const clientNow = () => (USE_MOCKS ? DEMO_NOW : Math.floor(Date.now() / MINUTE) * MINUTE)
const serverNow = () => (USE_MOCKS ? DEMO_NOW : null)

/** "Good evening, Sreypich" + date line. Live mode fills the time-based parts in the browser. */
export function Greeting({
  firstName,
  city = "Phnom Penh",
  temp = "29°",
}: {
  firstName: string
  city?: string
  temp?: string
}) {
  const now = useSyncExternalStore(subscribe, clientNow, serverNow)
  return (
    <div>
      <h1 className="text-h2 text-foreground">
        {now ? greeting(now) : "Welcome back"}, {firstName}
      </h1>
      <p className="mt-0.5 text-body-s text-faint">
        {now ? `${todayLabel(now)} · ` : ""}
        {city} · {temp}
      </p>
    </div>
  )
}
