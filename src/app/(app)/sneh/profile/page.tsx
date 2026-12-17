import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { SnehHeader } from "@/components/sneh/sneh-header"
import { SnehStatus } from "@/components/sneh/sneh-status"

export const metadata: Metadata = { title: "My dating profile · Sneh" }

export default function SnehProfilePage() {
  return (
    <>
      <MobileHeader title="My dating profile" backHref="/sneh" />
      <main className="mx-auto max-w-[680px] px-4 pt-2 pb-12 md:px-6 md:pt-7">
        <SnehHeader active="profile" />
        <SnehStatus />
      </main>
    </>
  )
}
