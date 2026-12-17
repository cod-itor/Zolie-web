"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Flag, Send, Star } from "lucide-react"

import { ShareDialog } from "@/components/feed/share-dialog"
import { ReportDialog } from "@/components/report/report-flow"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { fullNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { EventResponse } from "@/types/api"

import { useRsvp } from "./event-card"

/** RSVP card on the event page; becomes a sticky bottom bar on phones (Figma: Event detail · Mobile). */
export function EventRsvpPanel({ event }: { event: EventResponse }) {
  const [rsvp, set] = useRsvp(event)
  const [reportOpen, setReportOpen] = useState(false)
  const going =
    event.goingCount +
    (rsvp === "GOING" && event.myRsvp !== "GOING" ? 1 : rsvp !== "GOING" && event.myRsvp === "GOING" ? -1 : 0)
  const buttons = (
    <div className="grid grid-cols-2 gap-2">
      <Button
        size="lg"
        variant={rsvp === "GOING" ? "default" : "outline"}
        aria-pressed={rsvp === "GOING"}
        onClick={() => set("GOING")}
      >
        <Check /> {rsvp === "GOING" ? "Going" : "Going?"}
      </Button>
      <Button
        size="lg"
        variant={rsvp === "INTERESTED" ? "secondary" : "outline"}
        aria-pressed={rsvp === "INTERESTED"}
        onClick={() => set("INTERESTED")}
      >
        <Star className={cn(rsvp === "INTERESTED" && "fill-current")} /> Interested
      </Button>
    </div>
  )
  return (
    <>
      <aside className="hidden rounded-[24px] border border-line bg-surface p-5 shadow-sm lg:sticky lg:top-7 lg:block">
        <dl className="flex gap-6">
          <div>
            <dd className="text-h3">{fullNumber(going)}</dd>
            <dt className="text-caption text-faint">going</dt>
          </div>
          <div>
            <dd className="text-h3">{fullNumber(event.interestedCount)}</dd>
            <dt className="text-caption text-faint">interested</dt>
          </div>
        </dl>
        <div className="mt-4">{buttons}</div>
        {rsvp === "GOING" && (
          <p className="mt-2 text-caption text-success">You’re going · we’ll remind you the day before</p>
        )}
        <h3 className="mt-4 text-title-s">Friends going · {event.friendsGoingCount}</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {event.friendsGoing.map((f) => (
            <li key={f.id} className="flex items-center gap-2.5 text-body-m">
              <UserAvatar src={f.avatarUrl} alt="" size={32} />
              <Link href={`/u/${f.username}`} className="hover:underline">
                {f.displayName}
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-2 text-label-m text-brand-text hover:underline">
          See guest list
        </button>
        <div className="mt-4 flex gap-2">
          <ShareDialog url={`/events/${event.id}`} title={event.title}>
            <Button variant="secondary" className="flex-1">
              <Send /> Share
            </Button>
          </ShareDialog>
          <Button variant="ghost" size="icon" aria-label="Report event" onClick={() => setReportOpen(true)}>
            <Flag />
          </Button>
          <ReportDialog
            open={reportOpen}
            onOpenChange={setReportOpen}
            target={{ type: "event", id: event.id, ownerName: event.host.displayName.split(" ")[0] }}
          />
        </div>
      </aside>
      {/* Phones: sticky RSVP bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <p className="mb-2 text-caption text-faint">
          {fullNumber(going)} going · {event.friendsGoingCount} friends
        </p>
        {buttons}
      </div>
    </>
  )
}
