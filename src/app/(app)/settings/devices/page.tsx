import type { Metadata } from "next"

import { DevicesList } from "@/components/settings/devices-list"

export const metadata: Metadata = { title: "Devices" }

export default function DevicesPage() {
  return <DevicesList />
}
