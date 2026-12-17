import { AtSign, Cake, Mail, Pencil, Phone, User } from "lucide-react"

import { LinkRow, SettingsCard, SettingsPage } from "./settings-ui"

export function AccountSettings() {
  return (
    <SettingsPage title="Account">
      <SettingsCard title="Profile">
        <LinkRow
          icon={<Pencil />}
          title="Edit profile"
          description="Photo, name, bio, favourite places"
          href="/settings/profile"
        />
        <LinkRow icon={<User />} title="Display name" value="Sreypich Kim" href="/settings/profile" />
        <LinkRow icon={<AtSign />} title="Username" value="@sreypich.k" href="/settings/profile" />
      </SettingsCard>
      <SettingsCard title="Personal details" description="Only you can see these">
        <LinkRow icon={<Mail />} title="Email" value="s•••••h.k@gmail.com" href="/settings/security" />
        <LinkRow icon={<Phone />} title="Phone" value="+855 •• ••• 482" href="/settings/security" />
        <LinkRow icon={<Cake />} title="Birthday" value="12 Jun 1999" href="/settings/account" />
      </SettingsCard>
    </SettingsPage>
  )
}
