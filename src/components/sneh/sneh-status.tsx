"use client"

import { useState } from "react"
import { CircleX, Heart, Pause } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const OPTIONS = [
  { id: "on", title: "On", desc: "You show up in picks and can match.", icon: Heart, tone: "text-pink" },
  {
    id: "paused",
    title: "Paused",
    desc: "You’re hidden from new picks. Matches and chats stay.",
    icon: Pause,
    tone: "text-sun",
  },
  {
    id: "off",
    title: "Off",
    desc: "Your dating profile, likes and matches are hidden. You can turn it back on later.",
    icon: CircleX,
    tone: "text-danger",
  },
] as const

/** Sneh status (Figma: Sneh · Pause or turn off). */
export function SnehStatus() {
  const [status, setStatus] = useState<(typeof OPTIONS)[number]["id"]>("paused")
  const [length, setLength] = useState("1 month")
  return (
    <>
      <section className="mt-5 rounded-[28px] border border-line bg-surface p-5 md:p-6">
        <h2 className="text-h3">Sneh status</h2>
        <p className="text-body-s text-muted-foreground">Choose how visible you are on Sneh</p>
        <div role="radiogroup" aria-label="Sneh status" className="mt-4 flex flex-col gap-2.5">
          {OPTIONS.map((o) => (
            <label
              key={o.id}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-[18px] border p-4 has-focus-visible:shadow-focus",
                status === o.id ? "border-primary bg-brand-soft" : "border-line hover:bg-hover",
              )}
            >
              <span className={cn("flex size-10 items-center justify-center rounded-full bg-subtle", o.tone)}>
                <o.icon className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block text-title-s">{o.title}</span>
                <span className="block text-body-s text-muted-foreground">{o.desc}</span>
              </span>
              <input
                type="radio"
                name="sneh-status"
                value={o.id}
                checked={status === o.id}
                onChange={() => setStatus(o.id)}
                className="size-5 accent-[var(--zo-brand-primary)]"
              />
            </label>
          ))}
        </div>
        {status === "paused" && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-auto text-body-m">Pause for</span>
            {["1 week", "1 month", "Until I turn it on"].map((l) => (
              <Button
                key={l}
                size="sm"
                variant={length === l ? "default" : "outline"}
                aria-pressed={length === l}
                onClick={() => setLength(l)}
              >
                {l}
              </Button>
            ))}
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setStatus("on")}>
            Cancel
          </Button>
          <Button
            onClick={() =>
              toast.success(
                status === "on" ? "Sneh is on" : status === "paused" ? `Sneh paused for ${length}` : "Sneh is off",
              )
            }
          >
            {status === "paused" ? (
              <>
                <Pause /> Pause Sneh
              </>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </section>
      <section className="mt-5 flex flex-wrap items-center gap-3 rounded-[24px] bg-danger-soft p-5">
        <div className="mr-auto">
          <h2 className="text-title-s text-danger">Delete my dating profile</h2>
          <p className="text-body-s text-muted-foreground">
            Removes photos, prompts, likes and matches. Your main Zolie account stays.
          </p>
        </div>
        <Button variant="destructive" size="sm" onClick={() => toast.error("You’ll be asked to confirm by email")}>
          Delete
        </Button>
      </section>
    </>
  )
}
