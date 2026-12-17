import type { Metadata } from "next"

import { Appearance } from "@/components/settings/appearance"

export const metadata: Metadata = { title: "Language & theme" }

export default function LanguagePage() {
  return <Appearance />
}
