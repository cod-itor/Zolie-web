import type { Metadata } from "next"
import { AtSign, Calendar, Heart, Mail, MessageCircle, MessageSquareText, Sparkles, UserPlus } from "lucide-react"

import { SegmentRow, ToggleRow } from "@/components/settings/settings-controls"
import { SettingsCard, SettingsPage } from "@/components/settings/settings-ui"
import { getSettings } from "@/lib/api"

export const metadata: Metadata = { title: "Notification settings" }

export default async function NotificationSettingsPage() {
  const { notifications: n } = await getSettings()
  return (
    <SettingsPage title="Notifications">
      <SettingsCard title="Push notifications" description="What we ping you about">
        <ToggleRow
          icon={<Heart />}
          title="Reactions"
          description="When someone reacts to your posts and clips"
          defaultChecked={n.reactions}
          settingKey="notifications.reactions"
        />
        <ToggleRow
          icon={<MessageCircle />}
          title="Comments"
          description="Comments and replies"
          defaultChecked={n.comments}
          settingKey="notifications.comments"
        />
        <ToggleRow
          icon={<UserPlus />}
          title="New followers"
          defaultChecked={n.follows}
          settingKey="notifications.follows"
        />
        <ToggleRow icon={<AtSign />} title="Mentions" defaultChecked={n.mentions} settingKey="notifications.mentions" />
        <ToggleRow
          icon={<MessageSquareText />}
          title="Messages"
          defaultChecked={n.messages}
          settingKey="notifications.messages"
        />
        <ToggleRow
          icon={<Sparkles />}
          title="Sneh matches and intros"
          defaultChecked={n.sneh}
          settingKey="notifications.sneh"
        />
        <ToggleRow
          icon={<Calendar />}
          title="Event reminders"
          description="The day before events you’re going to"
          defaultChecked={n.events}
          settingKey="notifications.events"
        />
      </SettingsCard>
      <SettingsCard title="Quiet hours" description="Pause push notifications at night">
        <SegmentRow
          title="Quiet hours"
          description="10 PM – 7 AM, Phnom Penh time"
          options={["Off", "Weeknights", "Every night"]}
          defaultValue="Weeknights"
          settingKey="quietHours"
        />
      </SettingsCard>
      <SettingsCard title="Email">
        <ToggleRow
          icon={<Mail />}
          title="Weekly digest"
          description="Top posts and events near you, every Sunday"
          defaultChecked={n.email}
          settingKey="notifications.email"
        />
      </SettingsCard>
    </SettingsPage>
  )
}
