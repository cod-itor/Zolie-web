"use client"

/**
 * Notification preferences: GET / PUT /me/notification-preferences (PUT takes only the changed fields),
 * optimistic per toggle with rollback. Pause: pausedUntil = now + N hours; resume sends a past date
 * (the backend ignores null and clears the pause for a past date).
 */
import { useSWRConfig } from "swr"
import { toast } from "sonner"
import {
  AtSign,
  BellOff,
  Calendar,
  Heart,
  MessageCircle,
  MessageSquareText,
  Play,
  Sparkles,
  UserPlus,
} from "lucide-react"

import { InlineError } from "@/components/shared/data-states"
import { accountKeys } from "@/components/profile/profile-utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api, errorMessage } from "@/lib/api"
import { useApi } from "@/lib/api/hooks"
import { dateTime } from "@/lib/format"
import { useLocale } from "@/lib/i18n/locale"
import type { NotificationPreferencesRequest, NotificationPreferencesResponse } from "@/types/api"

import { ToggleRow } from "./settings-controls"
import { SettingsCard, SettingsPage } from "./settings-ui"
import { isPaused, PAUSE_OPTIONS, pauseUntil, RESUME_PAUSE } from "./settings-utils"

type Pref = Exclude<keyof NotificationPreferencesResponse, "pausedUntil">

export function NotificationSettings() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const {
    data,
    error,
    isLoading,
    mutate: reload,
  } = useApi(accountKeys.notificationPrefs, () => api.me.notificationPreferences())

  async function save(
    patch: NotificationPreferencesRequest,
    optimisticValue: Partial<NotificationPreferencesResponse>,
  ) {
    const before = data
    void mutate<NotificationPreferencesResponse>(
      accountKeys.notificationPrefs,
      (p) => (p ? { ...p, ...optimisticValue } : p),
      { revalidate: false },
    )
    try {
      const res = await api.me.updateNotificationPreferences(patch)
      void mutate(accountKeys.notificationPrefs, res, { revalidate: false })
      return res
    } catch (e) {
      void mutate(accountKeys.notificationPrefs, before, { revalidate: false })
      toast.error(t({ en: "Couldn’t save that setting", km: "មិនអាចរក្សាទុកការកំណត់បានទេ" }), {
        description: errorMessage(e, locale),
      })
      return null
    }
  }

  const rows: { key: Pref; icon: React.ReactNode; title: string; description?: string }[] = [
    {
      key: "likes",
      icon: <Heart />,
      title: t({ en: "Reactions", km: "ប្រតិកម្ម" }),
      description: t({ en: "When someone reacts to your posts and clips", km: "ពេលមាននរណាប្រតិកម្មលើការបង្ហោះ និងក្លីប" }),
    },
    {
      key: "comments",
      icon: <MessageCircle />,
      title: t({ en: "Comments", km: "មតិ" }),
      description: t({ en: "Comments and replies", km: "មតិ និងការឆ្លើយតប" }),
    },
    {
      key: "follows",
      icon: <UserPlus />,
      title: t({ en: "Followers", km: "អ្នកតាមដាន" }),
      description: t({ en: "New followers and requests", km: "អ្នកតាមដានថ្មី និងសំណើ" }),
    },
    { key: "mentions", icon: <AtSign />, title: t({ en: "Mentions", km: "ការលើកឈ្មោះ" }) },
    { key: "messages", icon: <MessageSquareText />, title: t({ en: "Messages", km: "សារ" }) },
    {
      key: "storyInteractions",
      icon: <Play />,
      title: t({ en: "Stories", km: "រឿង" }),
      description: t({ en: "Replies and sticker answers", km: "ការឆ្លើយតប និងចម្លើយស្ទីគ័រ" }),
    },
    {
      key: "matches",
      icon: <Sparkles />,
      title: t({ en: "Sneh matches and intros", km: "ការផ្គូផ្គង និងការណែនាំខ្លួននៅស្នេហ៍" }),
    },
    {
      key: "events",
      icon: <Calendar />,
      title: t({ en: "Event reminders", km: "ការរំលឹកព្រឹត្តិការណ៍" }),
      description: t({ en: "Before events you’re going to", km: "មុនព្រឹត្តិការណ៍ដែលអ្នកនឹងទៅ" }),
    },
  ]

  return (
    <SettingsPage title={{ en: "Notifications", km: "ការជូនដំណឹង" }}>
      {isLoading && !data ? (
        <>
          <Skeleton className="h-[120px] rounded-[24px]" />
          <Skeleton className="h-[460px] rounded-[24px]" />
        </>
      ) : !data ? (
        <InlineError error={error} onRetry={() => void reload()} />
      ) : (
        <>
          <SettingsCard
            title={{ en: "Pause all", km: "ផ្អាកទាំងអស់" }}
            description={{ en: "Take a break from push notifications", km: "សម្រាកពីការជូនដំណឹង" }}
          >
            {isPaused(data) ? (
              <div className="flex animate-scale-in flex-wrap items-center gap-3 rounded-[16px] bg-brand-soft p-3.5 text-on-soft">
                <BellOff className="size-5" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-title-s" lang={locale}>
                  {t({ en: "Paused until", km: "ផ្អាករហូតដល់" })} {dateTime(data.pausedUntil!, locale)}
                </span>
                <Button
                  size="sm"
                  className="press"
                  onClick={() => void save({ pausedUntil: RESUME_PAUSE }, { pausedUntil: null })}
                >
                  {t({ en: "Resume", km: "បន្ត" })}
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {PAUSE_OPTIONS.map((o) => (
                  <Button
                    key={o.hours}
                    variant="outline"
                    size="sm"
                    className="press"
                    lang={locale}
                    onClick={() => {
                      const until = pauseUntil(o.hours)
                      void save({ pausedUntil: until }, { pausedUntil: until })
                    }}
                  >
                    {t(o.label)}
                  </Button>
                ))}
              </div>
            )}
          </SettingsCard>
          <SettingsCard
            title={{ en: "Push notifications", km: "ការជូនដំណឹង" }}
            description={{ en: "What we tell you about", km: "អ្វីដែលយើងប្រាប់អ្នក" }}
          >
            {rows.map((r) => (
              <ToggleRow
                key={r.key}
                icon={r.icon}
                title={r.title}
                description={r.description}
                checked={data[r.key]}
                onChange={(v) => void save({ [r.key]: v }, { [r.key]: v })}
              />
            ))}
          </SettingsCard>
        </>
      )}
    </SettingsPage>
  )
}
