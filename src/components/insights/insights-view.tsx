"use client"

/**
 * Insights: GET /me/insights?days=7|14|28|90 → InsightsResponse
 *   { accountsReached, profileVisits, newFollowers, daily[], topPosts[], audience[] }
 * The range lives in the URL (?range=), the chart is loaded with next/dynamic, the previous range
 * stays on screen while the next one loads (keepPreviousData) and the cards dim slightly meanwhile.
 * Top posts prefetch the post page on hover.
 */
import { memo, useDeferredValue, useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { BarChart3, Eye, MapPin, UserPlus, Users } from "lucide-react"

import { InsightsBodySkeleton } from "@/components/profile/page-skeletons"
import { accountKeys } from "@/components/profile/profile-utils"
import { EmptyState } from "@/components/shared/bits"
import { InlineError, staggerStyle, useFirstLoad } from "@/components/shared/data-states"
import { SegmentedTabs } from "@/components/shared/segmented-tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { api } from "@/lib/api"
import { prefetch, useApi } from "@/lib/api/hooks"
import { keys } from "@/lib/api/keys"
import { compactNumber, fullNumber } from "@/lib/format"
import { useLocale, type Copy } from "@/lib/i18n/locale"
import { cn } from "@/lib/utils"
import type { DailyInsightResponse, InsightsResponse, PostType } from "@/types/api"

const ReachChart = dynamic(() => import("./reach-chart").then((m) => m.ReachChart), {
  ssr: false,
  loading: () => <Skeleton className="h-[296px] rounded-[24px] md:h-[328px]" />,
})

export const RANGES = [7, 14, 28, 90] as const
export type Range = (typeof RANGES)[number]

/** Pure: ?range= → a supported range (default 14). */
export function parseRange(raw: string | null): Range {
  const n = Number(raw)
  return (RANGES as readonly number[]).includes(n) ? (n as Range) : 14
}

type Metric = "reach" | "profileVisits" | "newFollowers"

const METRICS: { id: Metric; label: Copy; unit: Copy; title: Copy }[] = [
  {
    id: "reach",
    label: { en: "Reach", km: "ការឈានដល់" },
    unit: { en: "accounts reached", km: "គណនីដែលបានឈានដល់" },
    title: { en: "Accounts reached per day", km: "គណនីដែលបានឈានដល់ក្នុងមួយថ្ងៃ" },
  },
  {
    id: "profileVisits",
    label: { en: "Visits", km: "ការចូលមើល" },
    unit: { en: "profile visits", km: "ការចូលមើលប្រវត្តិរូប" },
    title: { en: "Profile visits per day", km: "ការចូលមើលប្រវត្តិរូបក្នុងមួយថ្ងៃ" },
  },
  {
    id: "newFollowers",
    label: { en: "Followers", km: "អ្នកតាមដាន" },
    unit: { en: "new followers", km: "អ្នកតាមដានថ្មី" },
    title: { en: "New followers per day", km: "អ្នកតាមដានថ្មីក្នុងមួយថ្ងៃ" },
  },
]

/** Pure: one daily series for the chart. */
export const series = (daily: DailyInsightResponse[], m: Metric) => daily.map((d) => ({ date: d.date, value: d[m] }))

/** Pure: audience rows with a share of the total (percent, rounded). */
export function audienceShares(audience: InsightsResponse["audience"]) {
  const total = audience.reduce((s, a) => s + a.viewers, 0)
  return audience.map((a) => ({ ...a, percent: total ? Math.round((a.viewers / total) * 100) : 0 }))
}

const TYPE: Record<PostType, Copy> = {
  text: { en: "Text", km: "អត្ថបទ" },
  photo: { en: "Photo", km: "រូបថត" },
  carousel: { en: "Photos", km: "រូបថតច្រើន" },
  video: { en: "Video", km: "វីដេអូ" },
  poll: { en: "Poll", km: "ការស្ទង់មតិ" },
  audio: { en: "Voice", km: "សំឡេង" },
}

export function InsightsView() {
  const { t, locale } = useLocale()
  const router = useRouter()
  const sp = useSearchParams()
  const range = parseRange(sp.get("range"))
  // The tab indicator follows the tap at once; the URL/data catch up in a transition
  const [pendingRange, setPendingRange] = useState<Range | null>(null)
  const [seenRange, setSeenRange] = useState(range)
  if (seenRange !== range) {
    setSeenRange(range)
    setPendingRange(null)
  }
  const [metric, setMetric] = useState<Metric>("reach")
  // Chart re-renders with the deferred metric, so the segmented control never waits for it
  const chartMetric = useDeferredValue(metric)
  const { data, error, isLoading, isValidating, mutate } = useApi(accountKeys.insights(range), () =>
    api.me.insights(range),
  )
  const firstLoad = useFirstLoad(!!data)
  const stale = !!data && data.days !== range && isValidating
  const m = METRICS.find((x) => x.id === chartMetric)!

  // Warm the other ranges once the first one is on screen → range switches render from cache
  const loaded = !!data
  useEffect(() => {
    if (!loaded) return
    const id = setTimeout(() => {
      for (const r of RANGES) if (r !== range) prefetch(accountKeys.insights(r), () => api.me.insights(r))
    }, 600)
    return () => clearTimeout(id)
    // once per mount is enough; SWR dedupes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded])

  const daily = data?.daily
  const sparks = useMemo(
    () =>
      daily
        ? {
            reach: daily.map((d) => d.reach),
            visits: daily.map((d) => d.profileVisits),
            followers: daily.map((d) => d.newFollowers),
          }
        : null,
    [daily],
  )
  const chartData = useMemo(() => (daily ? series(daily, chartMetric) : []), [daily, chartMetric])
  const metricItems = useMemo(() => METRICS.map((x) => ({ id: x.id, lang: locale, label: t(x.label) })), [locale, t])
  const controls = useMemo(
    () => (
      <SegmentedTabs<Metric>
        ariaLabel={t({ en: "Metric", km: "រង្វាស់" })}
        value={metric}
        onChange={setMetric}
        items={metricItems}
      />
    ),
    [metric, metricItems, t],
  )

  return (
    <div className="flex flex-col gap-4" lang={locale}>
      <div className="flex md:-mt-16 md:justify-end">
        <SegmentedTabs<`${Range}`>
          ariaLabel={t({ en: "Date range", km: "ចន្លោះពេល" })}
          value={`${pendingRange ?? range}`}
          onChange={(v) => {
            setPendingRange(Number(v) as Range)
            router.replace(v === "14" ? "/insights" : `/insights?range=${v}`, { scroll: false })
          }}
          items={RANGES.map((r) => ({
            id: `${r}` as const,
            lang: locale,
            label: t({ en: `${r} days`, km: `${r} ថ្ងៃ` }),
          }))}
        />
      </div>

      {isLoading && !data ? (
        <InsightsBodySkeleton />
      ) : error && !data ? (
        <InlineError error={error} onRetry={() => void mutate()} />
      ) : data ? (
        <div
          className={cn("flex flex-col gap-4 transition-opacity duration-standard", stale && "opacity-60")}
          aria-busy={stale}
        >
          <div className="grid gap-3 md:gap-4 lg:grid-cols-3">
            <StatCard
              label={t({ en: "Accounts reached", km: "គណនីដែលបានឈានដល់" })}
              icon={<Users />}
              value={data.accountsReached}
              spark={sparks!.reach}
              i={0}
            />
            <StatCard
              label={t({ en: "Profile visits", km: "ការចូលមើលប្រវត្តិរូប" })}
              icon={<Eye />}
              value={data.profileVisits}
              spark={sparks!.visits}
              i={1}
            />
            <StatCard
              label={t({ en: "New followers", km: "អ្នកតាមដានថ្មី" })}
              icon={<UserPlus />}
              value={data.newFollowers}
              spark={sparks!.followers}
              prefix="+"
              i={2}
            />
          </div>

          {data.daily.length > 0 ? (
            <ReachChart data={chartData} title={t(m.title)} unit={t(m.unit)} controls={controls} />
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[1fr_288px]">
            <section
              aria-labelledby="top-posts"
              className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
            >
              <h2 id="top-posts" className="mb-3 text-title-l text-foreground">
                {t({ en: "Top posts", km: "ការបង្ហោះល្អបំផុត" })}
              </h2>
              {data.topPosts.length === 0 ? (
                <EmptyState
                  className="py-6"
                  icon={<BarChart3 />}
                  title={t({ en: "No posts in this range", km: "គ្មានការបង្ហោះក្នុងចន្លោះនេះ" })}
                  description={t({ en: "Post something and check back.", km: "បង្ហោះអ្វីមួយ ហើយពិនិត្យម្តងទៀត។" })}
                />
              ) : (
                <ol className="-mx-2 flex flex-col">
                  {data.topPosts.map((p, i) => (
                    <li
                      key={p.postId}
                      className={firstLoad ? "animate-enter stagger" : undefined}
                      style={staggerStyle(i, firstLoad)}
                    >
                      <Link
                        href={`/post/${p.postId}`}
                        onMouseEnter={() => prefetch(keys.post(p.postId), () => api.posts.get(p.postId))}
                        onFocus={() => prefetch(keys.post(p.postId), () => api.posts.get(p.postId))}
                        className="flex items-center gap-3 rounded-[14px] p-2 transition-colors duration-micro outline-none hover:bg-subtle focus-visible:shadow-focus"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-soft text-label-m text-on-soft tabular-nums">
                          {i + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-title-s text-foreground">
                            {p.caption?.trim() || t(TYPE[p.type])}
                          </p>
                          <p className="truncate text-caption text-muted-foreground">
                            {t(TYPE[p.type])} · {compactNumber(p.likeCount)} {t({ en: "reactions", km: "ប្រតិកម្ម" })} ·{" "}
                            {fullNumber(p.commentCount)} {t({ en: "comments", km: "មតិ" })}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-title-s text-foreground tabular-nums">{fullNumber(p.reach)}</p>
                          <p className="text-caption text-faint">{t({ en: "reached", km: "បានឈានដល់" })}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section
              aria-labelledby="viewer-places"
              className="min-w-0 rounded-[24px] border border-line bg-surface p-4 md:p-5"
            >
              <h2 id="viewer-places" className="mb-3 text-title-l text-foreground">
                {t({ en: "Where viewers are", km: "អ្នកមើលនៅឯណា" })}
              </h2>
              {data.audience.length === 0 ? (
                <p className="flex items-center gap-2 py-6 text-body-s text-muted-foreground">
                  <MapPin className="size-4" aria-hidden="true" />
                  {t({ en: "Not enough viewers yet.", km: "មិនទាន់មានអ្នកមើលគ្រប់គ្រាន់។" })}
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {audienceShares(data.audience).map((l) => (
                    <li key={l.city}>
                      <div className="flex items-center justify-between gap-2 text-body-m text-foreground">
                        <span className="truncate">{l.city}</span>
                        <span className="tabular-nums">{l.percent}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                        <div
                          className="h-full origin-left rounded-full bg-brand transition-transform duration-large ease-enter"
                          style={{ transform: `scaleX(${l.percent / 100})` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </div>
  )
}

const Sparkline = memo(function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts = values
    .map(
      (v, i) =>
        `${((i / (values.length - 1)) * 100).toFixed(2)},${(28 - ((v - min) / (max - min || 1)) * 24).toFixed(2)}`,
    )
    .join(" ")
  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn("overflow-visible", className)}
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke="var(--zo-brand-primary)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
})

const StatCard = memo(function StatCard({
  label,
  icon,
  value,
  spark,
  prefix = "",
  i,
}: {
  label: string
  icon: React.ReactNode
  value: number
  spark: number[]
  prefix?: string
  i: number
}) {
  return (
    <div
      className="animate-enter rounded-[24px] border border-line bg-surface p-4 stagger md:p-5"
      style={{ "--i": i } as React.CSSProperties}
    >
      <div className="flex items-center justify-between text-body-m text-muted-foreground [&_svg]:size-[18px]">
        <h2>{label}</h2>
        {icon}
      </div>
      <div className="mt-1 flex items-end justify-between gap-4 lg:flex-col lg:items-stretch">
        <p className="text-[32px]/10 font-bold tracking-tight text-foreground">
          {value > 0 ? prefix : ""}
          {fullNumber(value)}
        </p>
        <Sparkline values={spark} className="mb-1 h-8 w-28 shrink-0 md:w-40 lg:mb-0 lg:w-[168px]" />
      </div>
    </div>
  )
})
