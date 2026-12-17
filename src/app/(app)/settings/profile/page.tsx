import type { Metadata } from "next"

import { EditProfileForm } from "@/components/settings/edit-profile-form"

export const metadata: Metadata = { title: "Edit profile" }

export default function EditProfilePage() {
  return <EditProfileForm />
}
