import type { Metadata } from "next"

import { CreatePostForm } from "@/components/feed/create-post-form"
import { MobileHeader } from "@/components/layout/mobile-header"

export const metadata: Metadata = { title: "New post" }

export default function CreatePage() {
  return (
    <>
      <MobileHeader title="New post" backHref="/home" />
      <main className="mx-auto max-w-[680px] px-4 pb-10 md:px-6 md:pt-10">
        <div className="rounded-[32px] md:border md:border-line md:bg-surface md:p-8 md:shadow-md">
          <h1 className="mb-6 hidden text-h3 md:block">New post</h1>
          <CreatePostForm />
        </div>
      </main>
    </>
  )
}
