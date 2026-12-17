import type { Metadata } from "next"
import { Ban, Check, Eye, Lock, Star, WifiOff } from "lucide-react"

import { SegmentRow, ToggleRow } from "@/components/settings/settings-controls"
import { LinkRow, SettingsCard, SettingsPage } from "@/components/settings/settings-ui"
import { getSettings } from "@/lib/api"

export const metadata: Metadata = { title: "Privacy" }

const WHO = ["Everyone", "Followers", "Nobody"]
const label = (w: string) => (w === "EVERYONE" ? "Everyone" : w === "NO_ONE" ? "Nobody" : "Followers")

export default async function PrivacyPage() {
  const s = await getSettings()
  return (
    <SettingsPage title="Privacy">
      <SettingsCard title="Account privacy">
        <ToggleRow
          icon={<Lock />}
          title="Private account"
          description="Only followers you approve see your posts, clips and stories"
          defaultChecked={s.privateAccount}
          settingKey="privateAccount"
        />
        <ToggleRow
          icon={<Eye />}
          title="Show when I’m online"
          description="Shows a green dot on your photo"
          defaultChecked={s.activityStatus}
          settingKey="activityStatus"
        />
        <ToggleRow
          icon={<Check />}
          title="Read receipts"
          description="Let people see “Seen” under their messages"
          defaultChecked
          settingKey="readReceipts"
        />
        <ToggleRow
          icon={<WifiOff />}
          title="Data saver"
          description="Lower-quality video on mobile data"
          defaultChecked={s.dataSaver}
          settingKey="dataSaver"
        />
      </SettingsCard>
      <SettingsCard title="Interactions" description="Choose who can reach you">
        <SegmentRow
          title="Who can message me"
          description="Who can start a chat with you"
          options={WHO}
          defaultValue={label(s.whoCanMessage)}
          settingKey="whoCanMessage"
        />
        <SegmentRow
          title="Who can mention me"
          description="Who can @mention you"
          options={WHO}
          defaultValue="Everyone"
          settingKey="whoCanMention"
        />
        <SegmentRow
          title="Who can reply to my stories"
          description="Who can reply to your stories"
          options={WHO}
          defaultValue={label(s.storyRepliesFrom)}
          settingKey="storyRepliesFrom"
        />
      </SettingsCard>
      <SettingsCard title="People">
        <LinkRow
          icon={<Star />}
          title="Close friends"
          description="Your green-ring story list"
          value="12 people"
          href="/settings/privacy"
        />
        <LinkRow icon={<Ban />} title="Blocked accounts" value="3" href="/settings/privacy" />
      </SettingsCard>
    </SettingsPage>
  )
}
