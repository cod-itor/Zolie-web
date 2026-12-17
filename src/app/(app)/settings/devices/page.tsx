import type { Metadata } from "next"

import { DevicesList } from "@/components/settings/devices-list"
import { SettingsPage } from "@/components/settings/settings-ui"
import { devices } from "@/mocks"

export const metadata: Metadata = { title: "Devices" }

export default function DevicesPage() {
  return (
    <SettingsPage title="Devices">
      <DevicesList devices={devices} />
    </SettingsPage>
  )
}
