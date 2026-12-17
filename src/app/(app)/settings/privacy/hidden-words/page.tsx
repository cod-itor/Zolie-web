import type { Metadata } from "next"

import { HiddenWords } from "@/components/settings/account-privacy"

export const metadata: Metadata = { title: "Hidden words" }

export default function Page() {
  return <HiddenWords />
}
