"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAuthGate } from "@/components/guest/auth-gate"
import { followUser } from "@/lib/api/mutations"

/** Follow / Following / Follow back / Requested toggle. */
export function FollowButton({
  userId,
  name,
  initial = false,
  followsMe,
  isPrivate,
  size = "default",
  className,
}: {
  userId: string
  name: string
  initial?: boolean
  followsMe?: boolean
  isPrivate?: boolean
  size?: "sm" | "default" | "lg"
  className?: string
}) {
  const [state, setState] = useState<"none" | "following" | "requested">(initial ? "following" : "none")
  const gate = useAuthGate()
  const label =
    state === "following" ? "Following" : state === "requested" ? "Requested" : followsMe ? "Follow back" : "Follow"
  return (
    <Button
      size={size}
      variant={state === "none" ? "default" : "secondary"}
      aria-pressed={state !== "none"}
      className={className}
      onClick={() => {
        if (gate({ action: "follow", name: name.split(" ")[0] })) return
        const next = state === "none" ? (isPrivate ? "requested" : "following") : "none"
        setState(next)
        void followUser(userId, next !== "none")
        if (next === "requested") toast(`Follow request sent to ${name}`)
      }}
    >
      {label}
    </Button>
  )
}
