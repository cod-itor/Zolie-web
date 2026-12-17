import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, ShieldCheck } from "lucide-react"

import { RequestActions } from "@/components/messages/request-actions"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { getConversations } from "@/lib/api"

export const metadata: Metadata = { title: "Message requests" }

export default async function RequestsPage() {
  const requests = (await getConversations()).filter((c) => c.isRequest)
  return (
    <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-y-auto">
      <header className="flex h-[76px] shrink-0 items-center gap-3 border-b border-line bg-surface px-5">
        <Link
          href="/messages"
          aria-label="Back"
          className="flex size-10 items-center justify-center rounded-full hover:bg-subtle lg:hidden"
        >
          <ArrowLeft className="size-6" />
        </Link>
        <h1 className="text-title-l">Message requests · {requests.length}</h1>
      </header>
      <div className="mx-auto w-full max-w-[640px] p-5">
        <p className="flex items-start gap-3 rounded-[18px] bg-brand-soft p-4 text-body-s text-on-soft">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          These are from people you don’t follow. They can’t see that you’ve read their message until you accept. Links
          and photos stay hidden until then.
        </p>
        <ul className="mt-4 flex flex-col gap-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-[20px] border border-line bg-surface p-4">
              <div className="flex items-center gap-3">
                <UserAvatar src={r.avatarUrl} alt="" size={48} />
                <div className="min-w-0 flex-1">
                  <p className="text-title-s">{r.title}</p>
                  <p className="text-caption text-faint">
                    @{r.participants[0].username} · <RelativeTime iso={r.lastMessageAt} />
                  </p>
                </div>
              </div>
              <p className="mt-3 rounded-[14px] bg-subtle px-4 py-2.5 text-body-m">{r.lastMessage}</p>
              <RequestActions name={r.title} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
