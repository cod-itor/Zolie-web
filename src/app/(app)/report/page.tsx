import { Suspense } from "react"
import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import type { ReportTarget, ReportTargetType } from "@/components/report/report-flow"
import { ReportPageCard } from "@/components/report/report-page-card"
import { Skeleton } from "@/components/ui/skeleton"
import { getEvent, getPost, getProfile } from "@/lib/api"

export const metadata: Metadata = { title: "Report" }

const TYPES: ReportTargetType[] = ["post", "clip", "comment", "message", "account", "event", "bug"]

async function resolveTarget(
  searchParams: PageProps<"/report">["searchParams"],
): Promise<{ target: ReportTarget; backHref: string }> {
  const sp = await searchParams
  const rawType = typeof sp.type === "string" ? sp.type : "bug"
  const type = (TYPES as string[]).includes(rawType) ? (rawType as ReportTargetType) : "bug"
  const id = typeof sp.id === "string" ? sp.id : undefined
  const first = (name?: string) => name?.split(" ")[0]

  if (id && (type === "post" || type === "clip")) {
    const post = await getPost(id)
    return { target: { type, id, ownerName: first(post?.author.displayName) }, backHref: `/post/${id}` }
  }
  if (id && type === "event") {
    const event = await getEvent(id)
    return { target: { type, id, ownerName: first(event?.host.displayName) }, backHref: `/events/${id}` }
  }
  if (id && type === "account") {
    const profile = await getProfile(id)
    return { target: { type, id, ownerName: first(profile?.displayName) }, backHref: `/u/${id}` }
  }
  return { target: { type, id }, backHref: type === "bug" ? "/settings/help" : "/home" }
}

async function Report({ searchParams }: { searchParams: PageProps<"/report">["searchParams"] }) {
  const { target, backHref } = await resolveTarget(searchParams)
  return <ReportPageCard target={target} backHref={backHref} />
}

export default function ReportPage(props: PageProps<"/report">) {
  return (
    <>
      <MobileHeader title="Report" backHref="/home" />
      <main className="px-4 pt-4 pb-16 md:px-8 md:pt-16">
        <Suspense fallback={<Skeleton className="mx-auto h-[620px] w-full max-w-[480px] rounded-[28px]" />}>
          <Report searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  )
}
