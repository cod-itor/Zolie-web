import type { Metadata } from "next"

import { ProfileSetup } from "@/components/auth/asides"

export const metadata: Metadata = { title: "Finish your profile" }

export default function ProfileStepPage() {
  return <ProfileSetup />
}
