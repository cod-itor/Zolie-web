import { Suspense } from "react"
import type { Metadata } from "next"

import { REASON_LABEL } from "@/components/admin/reason-badge"
import { Skeleton } from "@/components/ui/skeleton"
import { getAdminLog } from "@/lib/api"
import { clockTime, shortDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { AdminLogEntry } from "@/types/api"

export const metadata: Metadata = { title: "Actions log" }

const ACTION: Record<AdminLogEntry["action"], { label: string; tone: string }> = {
  REMOVE: { label: "Removed", tone: "bg-danger-soft text-danger" },
  SUSPEND: { label: "Suspended", tone: "bg-danger-soft text-danger" },
  SNEH_REMOVE: { label: "Sneh removed", tone: "bg-danger-soft text-danger" },
  WARN: { label: "Warned", tone: "bg-warning-soft text-warning" },
  DISMISS: { label: "Dismissed", tone: "bg-subtle text-muted-foreground" },
  UNSUSPEND: { label: "Unsuspended", tone: "bg-success-soft text-success" },
}

async function Log() {
  const entries = await getAdminLog()
  return (
    <ol className="overflow-hidden rounded-[20px] border border-line bg-surface">
      {entries.map((e) => (
        <li
          key={e.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-3 last:border-b-0"
        >
          <span
            className={cn(
              "w-[108px] shrink-0 rounded-full px-2.5 py-0.5 text-center text-label-s",
              ACTION[e.action].tone,
            )}
          >
            {ACTION[e.action].label}
          </span>
          <span className="min-w-0 flex-1 text-body-m text-foreground">
            {e.target}
            {e.reason && <span className="text-muted-foreground"> · {REASON_LABEL[e.reason]}</span>}
          </span>
          <span className="text-caption text-faint">
            @{e.moderator} · {shortDate(e.at)}, {clockTime(e.at)}
          </span>
        </li>
      ))}
    </ol>
  )
}

export default function ActionsPage() {
  return (
    <main className="max-w-[960px] px-4 pt-5 pb-12 md:px-8 md:pt-7">
      <h1 className="text-h1 text-foreground">Actions log</h1>
      <p className="mb-5 text-body-m text-muted-foreground">Every action a moderator took, newest first</p>
      <Suspense fallback={<Skeleton className="h-[420px] rounded-[20px]" />}>
        <Log />
      </Suspense>
    </main>
  )
}
