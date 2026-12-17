"use client"

/**
 * /report as a full page — for links from Help, emails and anywhere without a dialog.
 *   /report                          → problem report (bug variant; no endpoint, copies a text report)
 *   /report?type=post&id=…           → safety report for that post (label = author, from GET /posts/{id})
 *   /report?type=reel&id=…           → GET /reels/{id}
 *   /report?type=user&username=…     → GET /users/{username} (id + name)
 *   /report?type=comment|story|message&id=…[&label=…]
 */
import { useRouter, useSearchParams } from "next/navigation"

import { InlineError } from "@/components/shared/data-states"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import type { ReportTargetType } from "@/types/api"

import { ReportFlow, type ReportTarget } from "./report-flow"

const TYPES: ReportTargetType[] = ["user", "post", "reel", "comment", "story", "message"]
/** Old links used "clip" / "account" */
const ALIASES: Record<string, ReportTargetType> = { clip: "reel", account: "user" }

/** Pure: read the report target from the query string ("bug" when there is none). */
export function parseReportQuery(sp: URLSearchParams): {
  type: ReportTargetType | "bug"
  id?: string
  username?: string
  label?: string
} {
  const raw = sp.get("type") ?? "bug"
  const type = (ALIASES[raw] ?? raw) as ReportTargetType
  const id = sp.get("id") ?? undefined
  const username = sp.get("username") ?? undefined
  const label = sp.get("label") ?? undefined
  if (!TYPES.includes(type)) return { type: "bug" }
  if (type === "user" && !id && !username) return { type: "bug" }
  if (type !== "user" && !id) return { type: "bug" }
  return { type, id, username, label }
}

function backHrefFor(q: ReturnType<typeof parseReportQuery>) {
  if (q.type === "post" && q.id) return `/post/${q.id}`
  if (q.type === "reel" && q.id) return `/clips?id=${q.id}`
  if (q.type === "user" && q.username) return `/u/${q.username}`
  return q.type === "bug" ? "/settings/help" : "/home"
}

export function ReportPageCard() {
  const router = useRouter()
  const sp = useSearchParams()
  const q = parseReportQuery(new URLSearchParams(sp.toString()))

  // Only the lookup this target needs (each one shares its cache key with the destination page)
  const post = useApi(q.type === "post" && q.id ? keys.post(q.id) : null, () => api.posts.get(q.id!))
  const reel = useApi(q.type === "reel" && q.id ? keys.reel(q.id) : null, () => api.reels.get(q.id!))
  const profile = useApi(q.type === "user" && q.username ? keys.profile(q.username) : null, () =>
    api.users.profile(q.username!),
  )
  const lookup = q.type === "post" ? post : q.type === "reel" ? reel : q.type === "user" && q.username ? profile : null

  const close = () => {
    if (window.history.length > 1) router.back()
    else router.push(backHrefFor(q))
  }

  let target: ReportTarget | "bug" | null = "bug"
  if (q.type !== "bug") {
    if (lookup?.isLoading) target = null
    else if (q.type === "post") target = { type: "post", id: q.id!, label: q.label ?? post.data?.author.displayName }
    else if (q.type === "reel") target = { type: "reel", id: q.id!, label: q.label ?? reel.data?.author.displayName }
    else if (q.type === "user")
      target = profile.data
        ? { type: "user", id: profile.data.id, label: profile.data.displayName }
        : q.id
          ? { type: "user", id: q.id, label: q.label }
          : null
    else target = { type: q.type, id: q.id!, label: q.label }
  }

  if (lookup?.error && !lookup.data && q.type === "user" && !q.id) {
    return <InlineError className="mx-auto max-w-[480px]" error={lookup.error} onRetry={() => void lookup.mutate()} />
  }

  if (!target) return <Skeleton className="mx-auto h-[620px] w-full max-w-[480px] rounded-[28px]" />

  return (
    <div className="mx-auto w-full max-w-[480px] animate-scale-in overflow-hidden rounded-[28px] border border-line bg-surface shadow-md">
      <ReportFlow target={target} onClose={close} />
    </div>
  )
}
