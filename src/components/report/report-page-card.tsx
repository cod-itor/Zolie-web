"use client"

import { useRouter } from "next/navigation"

import { ReportFlow, type ReportTarget } from "./report-flow"

/** /report as a full page — for links from Help, emails and anywhere without a dialog. */
export function ReportPageCard({ target, backHref }: { target: ReportTarget; backHref: string }) {
  const router = useRouter()
  return (
    <div className="mx-auto w-full max-w-[480px] overflow-hidden rounded-[28px] border border-line bg-surface shadow-md">
      <ReportFlow
        target={target}
        onClose={() => {
          if (window.history.length > 1) router.back()
          else router.push(backHref)
        }}
      />
    </div>
  )
}
