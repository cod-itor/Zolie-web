import type { Metadata } from "next"

import { InterestsSetup } from "@/components/auth/asides"

export const metadata: Metadata = { title: "Pick your interests" }

export default function InterestsPage() {
  return <InterestsSetup />
}
