"use client"

/**
 * Help & safety: GET /help/articles?topic= (EN/KM bodies, accordion) + "Your reports" GET /me/reports (cursor).
 */
import { useState } from "react"
import { ChevronDown, Flag, LifeBuoy, ShieldCheck } from "lucide-react"

import { accountKeys } from "@/components/profile/profile-utils"
import { REPORT_REASONS } from "@/components/report/report-flow"
import { InlineError, ListFooter, staggerStyle } from "@/components/shared/data-states"
import { RelativeTime } from "@/components/shared/relative-time"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { useApi, useCursorList } from "@/lib/api/hooks"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { HelpArticleResponse, HelpTopic, ReportStatus, ReportTargetType } from "@/types/api"

import { LinkRow, SettingsCard, SettingsPage } from "./settings-ui"
import { useEntrance } from "@/components/profile/use-entrance"

const TOPICS: { id: HelpTopic | "all"; label: Copy }[] = [
  { id: "all", label: { en: "Popular", km: "ពេញនិយម" } },
  { id: "account", label: { en: "Account", km: "គណនី" } },
  { id: "privacy", label: { en: "Privacy", km: "ឯកជនភាព" } },
  { id: "dating_safety", label: { en: "Sneh safety", km: "សុវត្ថិភាពស្នេហ៍" } },
  { id: "reporting", label: { en: "Reporting", km: "ការរាយការណ៍" } },
]

const STATUS: Record<ReportStatus, { label: Copy; tone: string }> = {
  open: { label: { en: "Received", km: "បានទទួល" }, tone: "bg-subtle text-muted-foreground" },
  reviewing: { label: { en: "In review", km: "កំពុងពិនិត្យ" }, tone: "bg-brand-soft text-on-soft" },
  resolved: { label: { en: "Action taken", km: "បានចាត់វិធានការ" }, tone: "bg-success-soft text-success" },
  dismissed: { label: { en: "No violation", km: "គ្មានការបំពាន" }, tone: "bg-subtle text-muted-foreground" },
}

const TARGET: Record<ReportTargetType, Copy> = {
  user: { en: "Account", km: "គណនី" },
  post: { en: "Post", km: "ការបង្ហោះ" },
  reel: { en: "Clip", km: "ក្លីប" },
  comment: { en: "Comment", km: "មតិ" },
  story: { en: "Story", km: "រឿង" },
  message: { en: "Message", km: "សារ" },
}

/** Pure: the article in the UI language (falls back to English when there is no Khmer copy). */
export function articleText(a: HelpArticleResponse, locale: "en" | "km") {
  const km = locale === "km"
  return {
    title: (km && a.titleKm) || a.titleEn,
    body: (km && a.bodyKm) || a.bodyEn,
    lang: km && a.titleKm ? "km" : "en",
  }
}

export function HelpCenter() {
  const { t, locale } = useLocale()
  const [topic, setTopic] = useState<HelpTopic | "all">("all")
  const [open, setOpen] = useState<number | null>(null)
  const { data, error, isLoading, mutate } = useApi(accountKeys.help(topic), () =>
    api.help.articles(topic === "all" ? undefined : topic),
  )
  const articles =
    topic === "all"
      ? (data ?? []).filter((a) => a.popular).concat((data ?? []).filter((a) => !a.popular))
      : (data ?? [])

  return (
    <SettingsPage title={{ en: "Help & safety", km: "ជំនួយ និងសុវត្ថិភាព" }}>
      <section className="rounded-[24px] bg-sunrise p-5 text-white shadow-brand" lang={locale}>
        <h2 className="flex items-center gap-2 text-title-l">
          <LifeBuoy className="size-5" aria-hidden="true" /> {t({ en: "How can we help?", km: "តើយើងអាចជួយអ្វីបាន?" })}
        </h2>
        <p className="mt-1 text-body-s text-white/90">
          {t({
            en: "Answers in Khmer and English about your account, privacy and staying safe.",
            km: "ចម្លើយជាភាសាខ្មែរ និងអង់គ្លេស អំពីគណនី ឯកជនភាព និងសុវត្ថិភាព។",
          })}
        </p>
      </section>

      <SettingsCard title={{ en: "Help centre", km: "មជ្ឈមណ្ឌលជំនួយ" }}>
        <div role="tablist" className="-mx-1 scrollbar-none flex gap-2 overflow-x-auto px-1 pb-1">
          {TOPICS.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              lang={locale}
              aria-selected={topic === x.id}
              onClick={() => {
                setTopic(x.id)
                setOpen(null)
              }}
              className={cn(
                "h-9 shrink-0 press rounded-full border px-4 text-label-m transition-colors duration-micro outline-none focus-visible:shadow-focus",
                topic === x.id
                  ? "border-primary bg-primary text-white"
                  : "border-line-default bg-surface hover:bg-subtle",
              )}
            >
              {t(x.label)}
            </button>
          ))}
        </div>
        {isLoading && !data ? (
          <div className="mt-3 flex flex-col gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 rounded-[14px]" />
            ))}
          </div>
        ) : error && !data ? (
          <InlineError compact className="mt-3" error={error} onRetry={() => void mutate()} />
        ) : articles.length === 0 ? (
          <p className="py-6 text-center text-body-m text-muted-foreground">
            {t({ en: "No articles here yet.", km: "មិនទាន់មានអត្ថបទ។" })}
          </p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {articles.map((a) => {
              const x = articleText(a, locale)
              const expanded = open === a.id
              return (
                <li key={a.id} className="animate-fade-in">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`help-${a.id}`}
                      onClick={() => setOpen(expanded ? null : a.id)}
                      className="flex w-full items-center gap-3 rounded-[12px] py-3 text-left text-title-s outline-none focus-visible:shadow-focus"
                    >
                      <span lang={x.lang} className="flex-1">
                        {x.title}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "size-5 shrink-0 text-muted-foreground transition-transform duration-standard ease-enter",
                          expanded && "rotate-180",
                        )}
                      />
                    </button>
                  </h3>
                  <div id={`help-${a.id}`} className="collapsible" data-collapsed={expanded ? undefined : "true"}>
                    <div className="min-h-0 overflow-hidden">
                      <p lang={x.lang} className="pb-4 text-body-m whitespace-pre-line text-muted-foreground">
                        {x.body}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </SettingsCard>

      <SettingsCard title={{ en: "Get help", km: "ទទួលជំនួយ" }}>
        <LinkRow
          icon={<Flag />}
          title={{ en: "Report a problem", km: "រាយការណ៍បញ្ហា" }}
          description={{ en: "Something not working? Tell us", km: "មានអ្វីមិនដំណើរការ? ប្រាប់យើង" }}
          href="/report"
        />
        <LinkRow
          icon={<ShieldCheck />}
          title={{ en: "Privacy settings", km: "ការកំណត់ឯកជនភាព" }}
          description={{ en: "Blocking, close friends, who can reach you", km: "ការបិទបាំង មិត្តជិតស្និទ្ធ អ្នកណាអាចទាក់ទងអ្នក" }}
          href="/settings/privacy"
        />
      </SettingsCard>

      <MyReports />
    </SettingsPage>
  )
}

function MyReports() {
  const { t, locale } = useLocale()
  const list = useCursorList(accountKeys.myReports, (cursor) => api.me.reports({ cursor, limit: 20 }))
  const firstLoad = useEntrance(!list.isLoading && list.items.length > 0, list.items.length > 0)
  return (
    <SettingsCard
      id="reports"
      title={{ en: "Your reports", km: "របាយការណ៍របស់អ្នក" }}
      description={{ en: "What you reported and what we did", km: "អ្វីដែលអ្នកបានរាយការណ៍ និងអ្វីដែលយើងបានធ្វើ" }}
    >
      {list.isLoading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-14 rounded-[14px]" />
          ))}
        </div>
      ) : list.error && list.items.length === 0 ? (
        <InlineError compact error={list.error} onRetry={() => void list.refresh()} />
      ) : list.items.length === 0 ? (
        <p className="py-6 text-center text-body-m text-muted-foreground" lang={locale}>
          {t({ en: "You haven’t reported anything.", km: "អ្នកមិនទាន់បានរាយការណ៍អ្វីទេ។" })}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {list.items.map((r, i) => {
            const style = staggerStyle(i, firstLoad)
            const reason = REPORT_REASONS.find((x) => x.value === r.reason)?.label
            return (
              <li
                key={r.id}
                style={style}
                className={cn("flex items-start gap-3 py-3", style && "animate-enter stagger")}
                lang={locale}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-title-s">
                    {t(TARGET[r.targetType])} · {reason ? t(reason) : r.reason}
                  </span>
                  {r.resolutionNote && (
                    <span className="block text-body-s text-muted-foreground">{r.resolutionNote}</span>
                  )}
                  <span className="block text-caption text-faint">
                    <RelativeTime iso={r.createdAt} long />
                  </span>
                </span>
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-label-s", STATUS[r.status].tone)}>
                  {t(STATUS[r.status].label)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <ListFooter list={list} />
    </SettingsCard>
  )
}
