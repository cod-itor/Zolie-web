"use client"

import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function RequestActions({ name }: { name: string }) {
  const [done, setDone] = useState<null | "accepted" | "deleted">(null)
  if (done)
    return (
      <p className="mt-3 text-body-s text-muted-foreground">
        {done === "accepted" ? `Accepted — ${name} is now in your inbox.` : "Request deleted."}
      </p>
    )
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      <Button onClick={() => (setDone("accepted"), toast.success(`You can now chat with ${name}`))}>Accept</Button>
      <Button variant="outline" onClick={() => setDone("deleted")}>
        Delete
      </Button>
      <Button variant="destructive-soft" onClick={() => (setDone("deleted"), toast(`${name} is blocked`))}>
        Block
      </Button>
    </div>
  )
}
