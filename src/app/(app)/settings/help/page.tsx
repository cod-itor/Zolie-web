import type { Metadata } from "next"
import { BookOpen, Flag, HeartHandshake, LifeBuoy, MessageCircleQuestion, ShieldCheck } from "lucide-react"

import { LinkRow, SettingsCard, SettingsPage } from "@/components/settings/settings-ui"

export const metadata: Metadata = { title: "Help & safety" }

export default function HelpPage() {
  return (
    <SettingsPage title="Help & safety">
      <section className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand">
        <h2 className="flex items-center gap-2 text-title-l">
          <LifeBuoy className="size-5" /> Need help right now?
        </h2>
        <p className="mt-1 text-body-s text-white/90">
          Our team in Phnom Penh answers in Khmer and English, usually within a few hours.
        </p>
      </section>
      <SettingsCard title="Get help">
        <LinkRow
          icon={<MessageCircleQuestion />}
          title="Help centre"
          description="Answers to common questions"
          href="/settings/help"
        />
        <LinkRow
          icon={<Flag />}
          title="Report a problem"
          description="Something not working? Tell us"
          href="/report?type=bug"
        />
        <LinkRow icon={<HeartHandshake />} title="Contact support" description="Chat with a person" href="/messages" />
      </SettingsCard>
      <SettingsCard title="Safety">
        <LinkRow
          icon={<ShieldCheck />}
          title="Safety centre"
          description="Blocking, reporting and staying safe on Sneh"
          href="/settings/help"
        />
        <LinkRow icon={<BookOpen />} title="Community rules" href="/settings/help" />
        <LinkRow icon={<BookOpen />} title="Terms and Privacy Policy" href="/settings/help" />
      </SettingsCard>
    </SettingsPage>
  )
}
