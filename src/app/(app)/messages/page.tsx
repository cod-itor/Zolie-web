import type { Metadata } from "next"
import { MessageSquareText, Pencil } from "lucide-react"

import { EmptyState } from "@/components/shared/bits"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Messages" }

/** Desktop: nothing selected yet (Figma: Messages · Desktop · No chat open). Phones show the list instead. */
export default function MessagesIndex() {
  return (
    <div className="hidden flex-1 items-center justify-center lg:flex">
      <EmptyState
        icon={<MessageSquareText />}
        title="Pick a chat"
        description="Choose a conversation on the left or start a new one."
        action={
          <Button>
            <Pencil /> New message
          </Button>
        }
      />
    </div>
  )
}
