"use client"

import { createContext, useContext } from "react"

export type GateIntent = {
  action: "react" | "comment" | "follow" | "save" | "vote" | "message" | "more"
  name?: string
}

/** Returns true when the action was blocked (guest) and the join prompt opened. */
export type Gate = (intent: GateIntent) => boolean

const allow: Gate = () => false
export const GateContext = createContext<Gate>(allow)

/**
 * Call before any action that needs an account:
 *   if (gate({ action: "react" })) return
 * Signed-in screens have no <GuestGate>, so every action is allowed.
 */
export const useAuthGate = () => useContext(GateContext)
export const useIsGuest = () => useContext(GateContext) !== allow
