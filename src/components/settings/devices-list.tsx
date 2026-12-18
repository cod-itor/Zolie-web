"use client"

/**
 * Devices: GET /me/devices (phones registered for push notifications).
 * Removing one needs DELETE /me/devices/{pushToken}, but the API only returns the device's id, not its
 * token — so the list is read-only here, and "Log out everywhere else" (POST /me/sessions/revoke) is offered.
 */
import { Laptop, Smartphone, Tablet } from "lucide-react"

import { accountKeys } from "@/components/profile/profile-utils"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, staggerStyle } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { useLocale } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"

import { RevokeSessions } from "./security-form"
import { SettingsCard, SettingsPage } from "./settings-ui"
import { deviceKind } from "./settings-utils"
import { useEntrance } from "@/components/profile/use-entrance"

const ICON = { phone: Smartphone, tablet: Tablet, computer: Laptop }

export function DevicesList() {
  const { t, locale } = useLocale()
  const { data, error, isLoading, mutate } = useApi(accountKeys.devices, () => api.me.devices())
  const firstLoad = useEntrance(!isLoading && !!data?.length, !!data?.length)
  return (
    <SettingsPage title={{ en: "Devices", km: "ឧបករណ៍" }}>
      <SettingsCard
        title={{ en: "Phones with notifications", km: "ទូរសព្ទដែលទទួលការជូនដំណឹង" }}
        description={{
          en: "Devices where the Zolie app gets push notifications.",
          km: "ឧបករណ៍ដែលកម្មវិធី Zolie ទទួលការជូនដំណឹង។",
        }}
      >
        {isLoading && !data ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <Skeleton className="size-10 rounded-[12px]" />
                <Skeleton className="h-4 w-44 rounded-full" />
              </div>
            ))}
          </div>
        ) : !data ? (
          <InlineError compact error={error} onRetry={() => void mutate()} />
        ) : data.length === 0 ? (
          <EmptyState
            className="animate-fade-in py-6"
            icon={<Smartphone />}
            title={t({ en: "No phones yet", km: "មិនទាន់មានទូរសព្ទ" })}
            description={t({
              en: "Log in to the Zolie app on your phone to get notifications there.",
              km: "ចូលកម្មវិធី Zolie លើទូរសព្ទ ដើម្បីទទួលការជូនដំណឹង។",
            })}
          />
        ) : (
          <ul className="flex flex-col">
            {data.map((d, i) => {
              const Icon = ICON[deviceKind(d.platform)]
              const style = staggerStyle(i, firstLoad)
              return (
                <li
                  key={d.id}
                  style={style}
                  className={cn(
                    "flex items-center gap-3 border-t border-line py-3 first:border-t-0",
                    style && "animate-enter stagger",
                  )}
                >
                  <span className="flex size-10 items-center justify-center rounded-[12px] bg-subtle">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1" lang={locale}>
                    <span className="block truncate text-title-s">
                      {d.deviceName || t({ en: "Unnamed device", km: "ឧបករណ៍គ្មានឈ្មោះ" })}
                    </span>
                    <span className="block text-caption text-faint">
                      {d.platform}
                      {d.platform && d.lastSeenAt ? " · " : ""}
                      {d.lastSeenAt && (
                        <>
                          {t({ en: "Last active", km: "សកម្មចុងក្រោយ" })} <RelativeTime iso={d.lastSeenAt} long />
                        </>
                      )}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </SettingsCard>
      <RevokeSessions />
    </SettingsPage>
  )
}
