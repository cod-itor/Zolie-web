"use client"

import { useSyncExternalStore } from "react"

/** "Chrome · macOS" from the browser itself (no location is guessed). */
function describe(ua: string) {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "your browser"
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : ""
  return os ? `${browser} · ${os}` : browser
}

export function DeviceLine() {
  const text = useSyncExternalStore(
    () => () => {},
    () => describe(navigator.userAgent),
    () => "this browser",
  )
  return <span className="block text-title-s text-foreground">{text}</span>
}
