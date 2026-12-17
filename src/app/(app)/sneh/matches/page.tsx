import Link from "next/link"
import type { Metadata } from "next"
import { MessageSquareText, Sparkles } from "lucide-react"

import { MobileHeader } from "@/components/layout/mobile-header"
import { RelativeTime } from "@/components/shared/relative-time"
import { UserAvatar } from "@/components/shared/user-avatar"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehSide } from "@/components/sneh/sneh-side"
import { Button } from "@/components/ui/button"
import { getSnehMatches } from "@/lib/api"
import { hasKhmer } from "@/lib/format"

export const metadata: Metadata = { title: "Matches · Sneh" }

export default async function MatchesPage() {
  const matches = await getSnehMatches()
  return (
    <>
      <MobileHeader title="Matches" backHref="/sneh" />
      <div className="mx-auto flex max-w-[1176px] gap-8 px-4 pt-2 pb-12 md:px-6 md:pt-7 xl:px-10">
        <main className="min-w-0 flex-1 xl:max-w-[640px]">
          <SnehHeader active="matches" />
          <ul className="mt-5 flex flex-col gap-3">
            {matches.map((m) => {
              const msg = m.lastMessage ?? m.introMessage ?? ""
              return (
                <li key={m.id} className="flex items-center gap-4 rounded-[24px] border border-line bg-surface p-4">
                  <UserAvatar src={m.card.photos[0]} alt="" size={64} ring="story" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-title-m">
                      {m.card.name}, {m.card.age}
                      <span className="text-caption font-medium text-faint">
                        matched <RelativeTime iso={m.matchedAt} long />
                      </span>
                    </p>
                    <p
                      lang={hasKhmer(msg) ? "km" : undefined}
                      className="mt-0.5 flex items-center gap-1.5 truncate text-body-s text-muted-foreground"
                    >
                      {m.introMessage && <Sparkles className="size-3.5 shrink-0 text-pink" />}
                      {m.introMessage ? `Intro: ${msg}` : msg}
                    </p>
                  </div>
                  <Button asChild>
                    <Link href={m.id === "m_sophea" ? "/messages/c_sophea" : "/messages/c_rithy"}>
                      <MessageSquareText /> {m.lastMessage ? "Open chat" : "Say hi"}
                    </Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        </main>
        <SnehSide />
      </div>
    </>
  )
}
