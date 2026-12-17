import type { Metadata } from "next"

import { GuestExplore } from "@/components/guest/guest-explore"

export const metadata: Metadata = {
  title: "Explore",
  description: "See what people across Cambodia are sharing on Zolie — no account needed.",
}

export default function GuestPage() {
  return <GuestExplore />
}
