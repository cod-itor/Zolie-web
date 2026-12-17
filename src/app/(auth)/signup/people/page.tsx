import type { Metadata } from "next"

import { PeopleSetup } from "@/components/auth/asides"

export const metadata: Metadata = { title: "People to follow" }

export default function PeoplePage() {
  return <PeopleSetup />
}
