import { Suspense } from "react"
import type { Metadata } from "next"

import { UploadClip } from "@/components/clips/upload-clip"
import { UploadClipHeading, UploadClipMobileHeader } from "@/components/clips/upload-heading"

export const metadata: Metadata = { title: "New clip" }

export default function UploadClipPage() {
  return (
    <>
      <UploadClipMobileHeader />
      <main className="mx-auto max-w-[760px] px-4 pb-10 md:px-6 md:pt-10">
        <div className="rounded-[32px] md:border md:border-line md:bg-surface md:p-8 md:shadow-md">
          <UploadClipHeading />
          <Suspense fallback={<div className="h-[420px] animate-pulse rounded-[24px] bg-subtle" />}>
            <UploadClip />
          </Suspense>
        </div>
      </main>
    </>
  )
}
