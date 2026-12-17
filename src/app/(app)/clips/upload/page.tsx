import type { Metadata } from "next"

import { UploadClip } from "@/components/clips/upload-clip"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "New clip" }

export default function UploadClipPage() {
  return (
    <>
      <MobileHeader title="New clip" backHref="/clips" />
      <main className="mx-auto max-w-[760px] px-4 pb-10 md:px-6 md:pt-10">
        <div className="rounded-[32px] md:border md:border-line md:bg-surface md:p-8 md:shadow-md">
          <h1 className="mb-6 hidden text-h3 md:block">New clip</h1>
          <UploadClip />
        </div>
      </main>
    </>
  )
}
