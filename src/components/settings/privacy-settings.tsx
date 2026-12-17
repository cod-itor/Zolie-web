"use client"

/**
 * Privacy: PATCH /me/settings (isPrivate, showOnlineStatus, readReceipts, whoCanMessage, whoCanMention,
 * storyRepliesFrom, hideDatingFromFollowing) + follow requests (GET /me/follow-requests, accept / decline)
 * + links to close friends and blocked accounts.
 */
import { useState } from "react"
import Link from "next/link"
import { useSWRConfig } from "swr"
import { Ban, VolumeX, ShieldMinus, MessageSquareOff, Check, Eye, EyeOff, Heart, Lock, Star, X } from "lucide-react"

import { InlineError, ListFooter } from "@/components/shared/data-states"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useCursorList } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { optimistic } from "@/lib/api/optimistic"
import { useMe, useSession } from "@/lib/auth/session"
import { useLocale } from "@/lib/i18n/locale"
import { useRealtime } from "@/lib/realtime/realtime"
import type { AudienceRule, UserSummaryResponse } from "@/types/api"

import { warmProfile } from "@/components/profile/followers-list"
import { firstName } from "@/components/profile/profile-utils"

import { SegmentRow, ToggleRow } from "./settings-controls"
import { LinkRow, SettingsCard, SettingsPage } from "./settings-ui"
import { AUDIENCE_OPTIONS } from "./settings-utils"
import { useSaveSettings } from "./use-settings"
import { PersonRowSkeleton } from "@/components/profile/page-skeletons"

export function PrivacySettings() {
  const { t } = useLocale()
  const me = useMe()
  const save = useSaveSettings()
  const s = me.settings
  const audience = AUDIENCE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }))

  return (
    <SettingsPage title={{ en: "Privacy", km: "ឯកជនភាព" }}>
      <SettingsCard title={{ en: "Account privacy", km: "ឯកជនភាពគណនី" }}>
        <ToggleRow
          icon={<Lock />}
          title={t({ en: "Private account", km: "គណនីឯកជន" })}
          description={
            s.isPrivate
              ? t({
                  en: "Only followers you approve see your posts, clips and stories",
                  km: "មានតែអ្នកតាមដានដែលអ្នកអនុម័តទេ ដែលឃើញការបង្ហោះ ក្លីប និងរឿង",
                })
              : t({
                  en: "Anyone can see your posts. Turning this off accepts all waiting requests.",
                  km: "គ្រប់គ្នាអាចមើលការបង្ហោះ។ ការបិទវានឹងទទួលសំណើទាំងអស់។",
                })
          }
          checked={s.isPrivate}
          onChange={(v) => void save({ isPrivate: v })}
        />
        <ToggleRow
          icon={<Eye />}
          title={t({ en: "Show when I’m online", km: "បង្ហាញពេលខ្ញុំអនឡាញ" })}
          description={t({ en: "Shows a green dot on your photo", km: "បង្ហាញចំណុចបៃតងលើរូបរបស់អ្នក" })}
          checked={s.showOnlineStatus}
          onChange={(v) => void save({ showOnlineStatus: v })}
        />
        <ToggleRow
          icon={<Check />}
          title={t({ en: "Read receipts", km: "បង្កាន់ដៃបានអាន" })}
          description={t({
            en: "Let people see “Seen” under their messages",
            km: "អនុញ្ញាតឲ្យគេឃើញ “បានឃើញ” នៅក្រោមសាររបស់គេ",
          })}
          checked={s.readReceipts}
          onChange={(v) => void save({ readReceipts: v })}
        />
        {me.dating?.eligible && (
          <ToggleRow
            icon={<Heart />}
            title={t({ en: "Hide Sneh from people I follow", km: "លាក់ស្នេហ៍ពីអ្នកដែលខ្ញុំតាមដាន" })}
            description={t({
              en: "People you follow won’t see your dating profile",
              km: "អ្នកដែលអ្នកតាមដាននឹងមិនឃើញប្រវត្តិរូបស្នេហ៍របស់អ្នកទេ",
            })}
            checked={s.hideDatingFromFollowing}
            onChange={(v) => void save({ hideDatingFromFollowing: v })}
          />
        )}
      </SettingsCard>

      <FollowRequests />

      <SettingsCard
        title={{ en: "Interactions", km: "អន្តរកម្ម" }}
        description={{ en: "Choose who can reach you", km: "ជ្រើសរើសអ្នកដែលអាចទាក់ទងអ្នក" }}
      >
        <SegmentRow<AudienceRule>
          title={t({ en: "Who can message me", km: "អ្នកណាអាចផ្ញើសារមកខ្ញុំ" })}
          options={audience}
          value={s.whoCanMessage}
          onChange={(v) => void save({ whoCanMessage: v })}
        />
        <SegmentRow<AudienceRule>
          title={t({ en: "Who can mention me", km: "អ្នកណាអាចលើកឈ្មោះខ្ញុំ" })}
          options={audience}
          value={s.whoCanMention}
          onChange={(v) => void save({ whoCanMention: v })}
        />
        <SegmentRow<AudienceRule>
          title={t({ en: "Who can reply to my stories", km: "អ្នកណាអាចឆ្លើយតបរឿងរបស់ខ្ញុំ" })}
          options={audience}
          value={s.storyRepliesFrom}
          onChange={(v) => void save({ storyRepliesFrom: v })}
        />
      </SettingsCard>

      <SettingsCard title={{ en: "People", km: "មនុស្ស" }}>
        <LinkRow
          icon={<Star />}
          title={{ en: "Close friends", km: "មិត្តជិតស្និទ្ធ" }}
          description={{ en: "Your green-ring story list", km: "បញ្ជីរឿងរង្វង់បៃតងរបស់អ្នក" }}
          href="/settings/privacy/close-friends"
        />
        <LinkRow
          icon={<Ban />}
          title={{ en: "Blocked accounts", km: "គណនីដែលបានបិទបាំង" }}
          href="/settings/privacy/blocked"
        />
        <LinkRow
          icon={<VolumeX />}
          title={{ en: "Muted accounts", km: "គណនីដែលបានបិទសំឡេង" }}
          href="/settings/privacy/muted"
        />
        <LinkRow
          icon={<ShieldMinus />}
          title={{ en: "Restricted accounts", km: "គណនីដែលបានកំហិត" }}
          href="/settings/privacy/restricted"
        />
        <LinkRow
          icon={<MessageSquareOff />}
          title={{ en: "Hidden words", km: "ពាក្យដែលលាក់" }}
          description={{ en: "Filter comments and message requests", km: "ត្រងមតិ និងសំណើសារ" }}
          href="/settings/privacy/hidden-words"
        />
        <LinkRow
          icon={<EyeOff />}
          title={{ en: "Profile & links", km: "ប្រវត្តិរូប និងតំណ" }}
          description={{ en: "Edit what people see on your profile", km: "កែអ្វីដែលគេឃើញលើប្រវត្តិរូប" }}
          href="/settings/profile"
        />
      </SettingsCard>
    </SettingsPage>
  )
}

/** Waiting follow requests (anchor #requests — the notifications page links here). */
function FollowRequests() {
  const { t, locale } = useLocale()
  const { mutate } = useSWRConfig()
  const { me, setMe } = useSession()
  const list = useCursorList(keys.followRequests, (cursor) => api.me.followRequests({ cursor, limit: 20 }))
  const [leaving, setLeaving] = useState<Record<string, "accepted" | "declined">>({})
  // Event-driven: a new request (STOMP notification) refreshes this list without polling
  useRealtime("notifications", ({ notification }) => {
    if (notification.type === "follow_request") void list.refresh()
  })

  if (!list.isLoading && list.items.length === 0 && !list.error) return null

  async function act(u: UserSummaryResponse, accept: boolean) {
    const before = list.items
    await optimistic({
      apply: () => {
        setLeaving((l) => ({ ...l, [u.id]: accept ? "accepted" : "declined" }))
        setTimeout(() => list.update((items) => items.filter((x) => x.id !== u.id)), 600)
        if (accept && me) setMe({ ...me, followerCount: me.followerCount + 1 })
      },
      rollback: () => {
        setLeaving((l) => Object.fromEntries(Object.entries(l).filter(([id]) => id !== u.id)))
        list.update(() => before)
        if (accept && me) setMe({ ...me })
      },
      request: () => (accept ? api.me.acceptFollowRequest(u.id) : api.me.declineFollowRequest(u.id)),
      onSuccess: () => void mutate(keys.followers(me?.id ?? "")),
      failMessage: t({ en: "Couldn’t update the request", km: "មិនអាចធ្វើបច្ចុប្បន្នភាពសំណើបានទេ" }),
      locale,
    })
  }

  return (
    <SettingsCard
      id="requests"
      title={{ en: "Follow requests", km: "សំណើតាមដាន" }}
      description={{ en: "People who want to follow you", km: "អ្នកដែលចង់តាមដានអ្នក" }}
    >
      {list.isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-3 py-1">
              <Skeleton className="size-11 rounded-full" />
              <Skeleton className="h-4 w-40 rounded-full" />
            </div>
          ))}
        </div>
      ) : list.error && list.items.length === 0 ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : (
        <ul className="flex flex-col">
          {list.items.map((u) => {
            const state = leaving[u.id]
            return (
              <li key={u.id} data-collapsed={state ? "true" : undefined} className="collapsible animate-enter">
                <div className="flex min-h-0 items-center gap-3 overflow-hidden py-2">
                  <Link
                    href={`/u/${u.username}`}
                    onMouseEnter={() => warmProfile(u.username)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-[14px] outline-none focus-visible:shadow-focus"
                  >
                    <UserAvatar src={u.avatarUrl} name={u.displayName} alt="" size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-title-s">{u.displayName}</span>
                      <span className="block truncate text-caption text-faint">@{u.username}</span>
                    </span>
                  </Link>
                  {state ? (
                    <span className="animate-scale-in text-label-m text-muted-foreground">
                      {state === "accepted"
                        ? t({ en: "Accepted", km: "បានទទួល" })
                        : t({ en: "Declined", km: "បានបដិសេធ" })}
                    </span>
                  ) : (
                    <>
                      <Button size="sm" className="press" onClick={() => void act(u, true)}>
                        <Check /> {t({ en: "Accept", km: "ទទួល" })}
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="outline"
                        className="press"
                        aria-label={t({
                          en: `Decline ${firstName(u.displayName)}`,
                          km: `បដិសេធ ${firstName(u.displayName)}`,
                        })}
                        onClick={() => void act(u, false)}
                      >
                        <X />
                      </Button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <ListFooter list={list} skeleton={<PersonRowSkeleton />} />
    </SettingsCard>
  )
}
