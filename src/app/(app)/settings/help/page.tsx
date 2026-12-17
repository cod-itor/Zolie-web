import type { Metadata } from "next"

import { HelpCenter } from "@/components/settings/help-center"

export const metadata: Metadata = { title: "Help & safety" }

export default function HelpPage() {
  return <HelpCenter />
}
