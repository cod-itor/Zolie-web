"use client"

/**
 * Left sidebar expanded / collapsed state.
 * - Source of truth: <html data-sidebar>, set before first paint by SIDEBAR_BOOT_SCRIPT (no flash).
 * - Desktop (≥1280px): defaults to expanded; the choice is remembered in localStorage.
 * - Tablet (768–1279px): always starts collapsed (icon rail); expanding floats the full sidebar over
 *   the content and it closes again after navigating — so it is not remembered there.
 * - Phones use the bottom navigation instead.
 */
import { useSyncExternalStore } from "react"

import { KEY_XL, XL } from "./sidebar-boot"

type State = "expanded" | "collapsed"

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function resolve(): State {
  if (window.innerWidth < XL) return "collapsed"
  return read(KEY_XL) === "collapsed" ? "collapsed" : "expanded"
}

const listeners = new Set<() => void>()
const apply = (s: State) => {
  document.documentElement.setAttribute("data-sidebar", s)
  listeners.forEach((l) => l())
}

/** Ctrl/⌘+B or "[" (outside text fields) toggles the sidebar on desktop and tablet */
let keysBound = false
function bindKeys() {
  if (keysBound) return
  keysBound = true
  window.addEventListener("keydown", (e) => {
    if (window.innerWidth < 768 || e.altKey || e.defaultPrevented) return
    const target = e.target as HTMLElement | null
    const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    const combo = (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "b"
    const bracket = e.key === "[" && !e.ctrlKey && !e.metaKey && !typing
    if (!combo && !bracket) return
    if (combo && typing) return
    e.preventDefault()
    toggleSidebar()
  })
}

function persist(next: State) {
  if (window.innerWidth >= XL) {
    try {
      localStorage.setItem(KEY_XL, next)
    } catch {}
  }
  apply(next)
}

function toggleSidebar() {
  persist(getSnapshot() === "expanded" ? "collapsed" : "expanded")
}

let resizeBound = false
let lastXl: boolean | null = null
function bindResize() {
  if (resizeBound) return
  resizeBound = true
  lastXl = window.innerWidth >= XL
  window.addEventListener("resize", () => {
    const xl = window.innerWidth >= XL
    if (xl !== lastXl) {
      lastXl = xl
      apply(resolve())
    }
  })
}

function subscribe(cb: () => void) {
  bindResize()
  bindKeys()
  listeners.add(cb)
  return () => void listeners.delete(cb)
}

const getSnapshot = (): State =>
  document.documentElement.getAttribute("data-sidebar") === "expanded" ? "expanded" : "collapsed"

export function useSidebar() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => "expanded" as State)
  const set = persist
  return {
    expanded: state === "expanded",
    toggle: () => set(state === "expanded" ? "collapsed" : "expanded"),
    collapse: () => set("collapsed"),
    /** Tablet: close the floating sidebar after navigating, without saving a preference */
    closeOverlay: () => {
      if (window.innerWidth < XL && getSnapshot() === "expanded") apply("collapsed")
    },
  }
}
