"use client"

import { useState } from "react"
import { Laptop, LogOut, Smartphone } from "lucide-react"
import { toast } from "sonner"

import { RelativeTime } from "@/components/shared/relative-time"
import { Button } from "@/components/ui/button"
import type { DeviceSession } from "@/types/api"

export function DevicesList({ devices }: { devices: DeviceSession[] }) {
  const [list, setList] = useState(devices)
  return (
    <section className="rounded-[24px] border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-title-m">Where you’re logged in</h2>
          <p className="text-caption text-faint">Don’t recognise a device? Log it out and change your password.</p>
        </div>
        {list.length > 1 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => (setList((l) => l.filter((d) => d.current)), toast.success("Logged out of other devices"))}
          >
            Log out others
          </Button>
        )}
      </div>
      <ul className="mt-3 flex flex-col">
        {list.map((d) => (
          <li key={d.id} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-subtle">
              {d.kind === "phone" ? <Smartphone className="size-5" /> : <Laptop className="size-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-title-s">{d.device}</span>
              <span className="block text-caption text-faint">
                {d.location} ·{" "}
                {d.current ? (
                  <span className="font-semibold text-success">This device</span>
                ) : (
                  <RelativeTime iso={d.lastActiveAt} long />
                )}
              </span>
            </span>
            {!d.current && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (setList((l) => l.filter((x) => x.id !== d.id)), toast(`Logged out of ${d.device}`))}
              >
                <LogOut /> Log out
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
