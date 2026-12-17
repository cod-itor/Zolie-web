import type { Metadata } from "next"

import { MobileHeader } from "@/components/layout/mobile-header"
import { PageWithRail } from "@/components/layout/page-columns"
import {
  NotificationsHeaderActions,
  NotificationsTitle,
  NotificationsView,
} from "@/components/notifications/notifications-view"

export const metadata: Metadata = { title: "Notifications" }

export default function NotificationsPage() {
  return (
    <>
      <MobileHeader title={<NotificationsTitle />} backHref="/home" actions={<NotificationsHeaderActions />} />
      <PageWithRail>
        <NotificationsView />
      </PageWithRail>
    </>
  )
}
